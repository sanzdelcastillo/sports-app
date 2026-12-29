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
    function s(t2) {
      t2.CapacitorUtils.Synapse = new Proxy({}, { get(a, o) {
        return new Proxy({}, { get(d, n) {
          return (c, p, r) => {
            const e = t2.Capacitor.Plugins[o];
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
    function u(t2) {
      t2.CapacitorUtils.Synapse = new Proxy({}, { get(a, o) {
        return t2.cordova.plugins[o];
      } });
    }
    function y(t2 = false) {
      typeof window > "u" || (window.CapacitorUtils = window.CapacitorUtils || {}, window.Capacitor !== void 0 && !t2 ? s(window) : window.cordova !== void 0 && u(window));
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

// src/server/index.ts
init_define_import_meta_env();

// src/server/calendar.ts
init_define_import_meta_env();

// src/data/rights/index.ts
init_define_import_meta_env();

// src/data/rights/ca.ts
init_define_import_meta_env();

// src/data/rights/types.ts
init_define_import_meta_env();
var one = (id) => ({ id });
var some = (id) => ({ id, some: true });
var split = (id) => ({ id, split: true });
var every = (id) => ({ id, every: true });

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
    id: "tsn-plus",
    name: "TSN Premium",
    shortName: "TSN Premium",
    url: "https://www.tsn.ca/soccer",
    app: "https://www.tsn.ca/live/",
    kind: "subscription",
    blurb: "TSN's full streaming plan: every La Liga game, most of them on no TV channel, plus everything on the TSN channels."
  },
  {
    id: "tsn",
    name: "TSN",
    shortName: "TSN",
    url: "https://www.tsn.ca/soccer",
    app: "https://www.tsn.ca/live/",
    kind: "subscription",
    blurb: "The five TSN channels, on TV or with TSN Standard: the Northern Super League, a La Liga game most weeks, and selected Champions League, NWSL, MLS and Canada national-team games."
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
  tsn: ["tsn-plus", "cable-ca"],
  rds: ["cable-ca"],
  sportsnet: ["cable-ca"]
};
var MAP = {
  epl: [one("fubo")],
  seriea: [one("fubo")],
  // TSN puts one or two games a round on TV and all the others on TSN Premium alone.
  laliga: [split("tsn-plus"), split("tsn"), some("rds")],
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
  nwsl: [some("tsn-plus"), some("tsn"), some("onesoccer")],
  nsl: [split("tsn"), split("tsn-plus"), some("rds")],
  wusl: [one("dazn")],
  wcc: [one("onesoccer")],
  // National teams
  uefanations: [one("dazn")],
  concacafnations: [one("onesoccer"), some("tsn")],
  goldcup: [one("onesoccer")]
};
var CA = {
  country: "ca",
  name: "Canada",
  place: "Canada",
  season: "2026-27",
  reviewedOn: "2026-12-29",
  voices: ["en", "fr"],
  perGame: false,
  named: ["laliga", "mls", "nwsl", "nsl", "canpl"],
  noListing: "Not listed for Canada yet",
  usual: "This competition's usual home in Canada.",
  providers: PROVIDERS,
  carriedBy: CARRIED_BY,
  ownApp: [],
  map: MAP,
  byClub: {},
  friendlies: [{ label: "Canada friendlies at home", covers: (home) => home.startsWith("canada"), routes: [one("onesoccer"), some("tsn")] }],
  alsoShown: ["l10", "l41", "l42", "l79"],
  // DAZN has UEFA's competitions in Canada until the summer of 2027. Paramount+ follows with the club cups.
  ends: { ucl: "2027-06-30", uel: "2027-06-30", uecl: "2027-06-30", uefanations: "2027-06-30" },
  vouched: {}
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
    blurb: "Half of the Europa League and Conference League, and three games a round of Portugal's league, free on its YouTube channel."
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
  // Three games a round, free (Posta, August 14, 2026).
  primeira: [some("claro-sports")],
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
var MX = {
  country: "mx",
  name: "Mexico",
  place: "Mexico",
  season: "2026-27",
  reviewedOn: "2026-12-29",
  voices: [],
  perGame: false,
  named: ["ligamx"],
  noListing: "Not listed for Mexico yet",
  usual: "This competition's usual home in Mexico.",
  providers: PROVIDERS2,
  carriedBy: CARRIED_BY2,
  ownApp: [],
  map: MAP2,
  byClub: {
    ligamx: [
      { clubs: ["Chivas"], match: /guadalajara|chivas/, routes: [one("prime-video")] },
      { clubs: ["Atl\xE9tico San Luis"], match: /san luis/, routes: [one("disney-plus"), some("univision")] },
      { clubs: ["Tigres", "Puebla", "Ju\xE1rez"], match: /tigres|puebla|juarez/, routes: [one("azteca7"), one("fox")] },
      { clubs: ["Atlante"], match: /atlante/, routes: [one("azteca7")] },
      { clubs: ["Le\xF3n", "Necaxa", "Pachuca", "Quer\xE9taro", "Tijuana"], match: /leon|necaxa|pachuca|queretaro|tijuana/, routes: [one("fox")] },
      { clubs: ["Am\xE9rica", "Cruz Azul"], match: /america|cruz azul/, routes: [one("univision"), one("tudn"), some("canal5")] },
      { clubs: ["Toluca"], match: /toluca/, routes: [one("univision"), one("tudn"), some("azteca7"), some("fox")] },
      { clubs: ["Pumas", "Monterrey", "Atlas", "Santos Laguna"], match: /pumas|u\.?n\.?a\.?m|monterrey|atlas|santos/, routes: [one("univision"), one("tudn"), some("canal5")] },
      { clubs: [], match: /./, routes: [some("univision"), some("fox")] }
    ]
  },
  friendlies: [{ label: "Mexico's friendlies", covers: (home, away) => home === "mexico" || away === "mexico", routes: [one("canal5"), one("azteca7"), some("univision"), some("prime-video")] }],
  alsoShown: ["ligamx", "l10"],
  // From 2027-28 ESPN with Disney+, and Paramount+, share the Champions League.
  ends: { ucl: "2027-06-30" },
  vouched: {}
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
    esIn: ["seriea", "bundesliga", "coppaitalia", "supercoppa", "ligamx"],
    blurb: "About half of Premier League games live, plus every game shown on NBC, but not those on USA Network. In Spanish: every Serie A and Bundesliga game, and Chivas, Tigres and Ju\xE1rez at home."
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
    blurb: "La Liga, Eredivisie, the FA Cup and Copa del Rey, in the ESPN app.",
    both: ["laliga"]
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
    blurb: "Every MLS game and the Leagues Cup, included with a standard Apple TV subscription.",
    both: ["mls"]
  },
  {
    id: "fox",
    name: "FOX One",
    shortName: "FOX One",
    url: "https://www.fox.com/sports/",
    kind: "subscription",
    blurb: "Every game on FOX, FS1, FS2 and FOX Deportes: national-team tournaments, European qualifiers, the Concacaf Nations League and selected Saudi Pro League games."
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
    blurb: "In Spanish: most Liga MX games of fourteen clubs, Copa Libertadores from 2027, and games shown on Univision and UniM\xE1s. Some are only on the TUDN channel."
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
    url: "https://www.beinsports.com/en-us",
    kind: "subscription",
    blurb: "The TV channel, in English and in Spanish: the big games of Ligue 1, Portugal's league and the Turkish S\xFCper Lig. Also inside Fubo and Fanatiz."
  },
  {
    // Its own app. It has the TV channel too, and every game that finds no room there. Anyone whose TV package has the
    // channel signs in with that (beIN's help pages, October 1, 2026).
    id: "bein-connect",
    name: "beIN SPORTS CONNECT",
    shortName: "beIN CONNECT",
    url: "https://connect.beinsports.com/",
    kind: "subscription",
    blurb: "beIN's app: every game of Ligue 1, Portugal's league and the Turkish S\xFCper Lig, also those that are not on TV. Included with the beIN SPORTS channel."
  },
  {
    id: "fanatiz",
    name: "Fanatiz",
    shortName: "Fanatiz",
    url: "https://www.fanatiz.com/",
    kind: "subscription",
    blurb: "Argentina's and Brazil's leagues, and the beIN SPORTS channels."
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
    blurb: "A free soccer channel from CBS with selected live games, some Liga MX in English among them."
  },
  {
    id: "telemundo-ahora",
    name: "Telemundo Deportes Ahora",
    shortName: "Telemundo Deportes Ahora",
    url: "https://www.telemundo.com/deportes",
    kind: "free",
    es: true,
    blurb: "In Spanish: a free sports channel from Telemundo with a Serie A or Bundesliga game on some weekends."
  },
  /* ---------- TV channels ---------- */
  { id: "nbc", name: "NBC", shortName: "NBC", url: "https://www.nbcsports.com/soccer/premier-league", app: "https://www.nbc.com/live", kind: "linear", antenna: true, blurb: "Broadcast TV. Free with an antenna. Its Premier League games also stream on Peacock." },
  { id: "usa-network", name: "USA Network", shortName: "USA Network", url: "https://www.nbcsports.com/soccer/premier-league", app: "https://www.usanetwork.com/", kind: "linear", blurb: "The cable home of the Premier League: around half the games, not on Peacock live." },
  { id: "nbcsn", name: "NBC Sports Network", shortName: "NBCSN", url: "https://www.nbcsports.com/soccer/premier-league", kind: "linear", blurb: "Shows some of the games that are otherwise only on Peacock." },
  { id: "telemundo", name: "Telemundo", shortName: "Telemundo", url: "https://www.telemundo.com/deportes", kind: "linear", antenna: true, es: true, blurb: "In Spanish. Broadcast TV, free with an antenna. Premier League, Serie A, Bundesliga and Liga MX games." },
  { id: "universo", name: "Universo", shortName: "Universo", url: "https://www.telemundo.com/deportes", kind: "linear", es: true, blurb: "In Spanish. Cable channel from Telemundo." },
  { id: "cbs", name: "CBS", shortName: "CBS", url: "https://www.cbssports.com/soccer/", kind: "linear", antenna: true, blurb: "Broadcast TV. Free with an antenna." },
  { id: "cbs-sports", name: "CBS Sports Network", shortName: "CBS Sports Network", url: "https://www.cbssports.com/soccer/", kind: "linear", blurb: "Cable channel with selected Champions League and Serie A games." },
  { id: "fox-tv", name: "FOX", shortName: "FOX", url: "https://www.foxsports.com/soccer", app: "https://www.foxsports.com/live/fox", kind: "linear", antenna: true, blurb: "Broadcast TV. Free with an antenna." },
  { id: "fs1", name: "FS1", shortName: "FS1", url: "https://www.foxsports.com/soccer", app: "https://www.foxsports.com/live/fs1", kind: "linear", blurb: "FOX Sports cable channel." },
  { id: "fs2", name: "FS2", shortName: "FS2", url: "https://www.foxsports.com/soccer", app: "https://www.foxsports.com/live/fs2", kind: "linear", blurb: "FOX Sports cable channel." },
  { id: "fox-deportes", name: "FOX Deportes", shortName: "FOX Deportes", url: "https://www.foxdeportes.com/", kind: "linear", es: true, blurb: "In Spanish. FOX Sports cable channel." },
  { id: "espn", name: "ESPN", shortName: "ESPN", url: "https://www.espn.com/watch/", kind: "linear", blurb: "Cable channel." },
  { id: "espn2", name: "ESPN2", shortName: "ESPN2", url: "https://www.espn.com/watch/", kind: "linear", blurb: "Cable channel." },
  { id: "espn-deportes", name: "ESPN Deportes", shortName: "ESPN Deportes", url: "https://www.espn.com/watch/", kind: "linear", es: true, blurb: "In Spanish. Cable channel." },
  { id: "abc", name: "ABC", shortName: "ABC", url: "https://www.espn.com/watch/", kind: "linear", antenna: true, blurb: "Broadcast TV. Free with an antenna." },
  { id: "tnt", name: "TNT", shortName: "TNT", url: "https://www.tntdrama.com/sports", kind: "linear", blurb: "Cable channel. Its soccer also streams on HBO Max." },
  { id: "tbs", name: "TBS", shortName: "TBS", url: "https://www.tbs.com/sports", kind: "linear", blurb: "Cable channel. Its soccer also streams on HBO Max." },
  { id: "trutv", name: "truTV", shortName: "truTV", url: "https://www.trutv.com/sports", kind: "linear", blurb: "Cable channel. Its soccer also streams on HBO Max." },
  { id: "univision-tv", name: "Univision", shortName: "Univision", url: "https://www.tudn.com/", kind: "linear", antenna: true, es: true, blurb: "In Spanish. Broadcast TV, free with an antenna." },
  { id: "unimas", name: "UniM\xE1s", shortName: "UniM\xE1s", url: "https://www.tudn.com/", kind: "linear", antenna: true, es: true, blurb: "In Spanish. Broadcast TV, free with an antenna." },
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
  "fox-deportes": ["fox", "fubo"],
  espn: ["espn-unlimited", "youtube-tv", "hulu-live", "fubo", "sling-orange", "directv", "cable"],
  espn2: ["espn-unlimited", "youtube-tv", "hulu-live", "fubo", "sling-orange", "directv", "cable"],
  "espn-deportes": ["espn-unlimited"],
  abc: ["espn-unlimited", "youtube-tv", "hulu-live", "fubo", "directv", "cable"],
  tnt: ["hbo-max", "youtube-tv", "hulu-live", "sling-blue", "sling-orange", "directv", "cable"],
  tbs: ["hbo-max", "youtube-tv", "hulu-live", "sling-blue", "sling-orange", "directv", "cable"],
  trutv: ["hbo-max", "youtube-tv", "hulu-live", "sling-blue", "directv", "cable"],
  "univision-tv": ["univision", "youtube-tv", "hulu-live", "cable"],
  unimas: ["univision", "youtube-tv", "hulu-live"],
  // Not inside ViX: TelevisaUnivision's own schedules name games that are on TUDN alone.
  tudn: ["youtube-tv", "hulu-live"],
  // Services that sit inside other services.
  "espn-plus": ["espn-unlimited", "hulu-live", "fubo", "directv"],
  bein: ["fubo", "fanatiz"],
  "bein-connect": ["bein", "fubo", "fanatiz"]
};
var FOX_SPLIT = [split("fs1"), split("fs2"), split("fox-tv"), some("univision")];
var CONMEBOL_CUPS = [one("univision"), some("tudn"), some("univision-tv"), some("unimas")];
var ON_BEIN = [every("bein-connect"), some("bein")];
var LEAGUE_ROUTES = {
  mls: [every("apple-tv-mls"), some("fs1")],
  // NBC splits every round: roughly half on Peacock, half on USA Network, a few on NBC (which Peacock also streams).
  epl: [split("peacock"), split("usa-network"), some("nbc"), some("telemundo"), some("universo")],
  laliga: [every("espn-plus"), some("espn-deportes")],
  // Telemundo has Italy and Germany in Spanish through 2029, and Peacock streams every one of those league games.
  seriea: [every("paramount-plus"), every("peacock"), some("cbs-sports"), some("telemundo"), some("universo")],
  ligue1: [...ON_BEIN, some("tubi")],
  ucl: [every("paramount-plus"), some("cbs-sports"), some("dazn"), some("univision")],
  // Nearly all of them, but USA Network has some to itself.
  bundesliga: [one("fandango"), every("peacock"), some("usa-network"), some("telemundo"), some("universo")],
  eredivisie: [one("espn-plus")],
  // Every game, from the 2026-27 season (beIN's announcement of July 23, 2026).
  primeira: ON_BEIN,
  // Cups and continental competitions
  eflcup: [one("paramount-plus")],
  facup: [one("espn-plus")],
  communityshield: [every("espn-plus")],
  uel: [every("paramount-plus"), some("cbs-sports"), some("univision")],
  uecl: [every("paramount-plus"), some("univision")],
  uefasupercup: [every("paramount-plus")],
  copadelrey: [one("espn-plus"), some("espn-deportes")],
  supercopa: [one("espn-plus")],
  coppaitalia: [one("paramount-plus"), some("peacock"), some("telemundo")],
  supercoppa: [one("paramount-plus"), some("peacock"), some("telemundo")],
  // Germany's cup: ESPN's contract ended with 2025-26 and no U.S. service has all of it since.
  dfbpokal: [],
  leaguescup: [every("apple-tv-mls"), some("univision")],
  // CBS had it through 2026. Nobody has been named for 2027.
  usopencup: [some("paramount-plus"), some("cbs-sports")],
  brasileirao: [one("fanatiz")],
  // CBS shows a game or two a round, not all six.
  spfl: [some("paramount-plus"), some("cbs-sports")],
  superlig: ON_BEIN,
  argprimera: [one("fanatiz"), some("paramount-plus"), some("univision"), some("tudn"), some("fox-deportes")],
  // FOX shows about three games a round. Fubo only carries FOX's channels.
  saudipro: [some("fox"), some("fs2"), some("fox-deportes")],
  // MLS NEXT Pro.
  l909: [one("onefootball")],
  // England's second division: selected games only, so nothing is claimed until a game is listed.
  championship: [some("paramount-plus"), some("cbs-sports")],
  // Women's competitions
  wsl: [every("paramount-plus"), some("cbs-sports")],
  wwc: [every("netflix")],
  uwcl: [every("paramount-plus"), some("cbs-sports"), some("espn-plus")],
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
  libertadores: CONMEBOL_CUPS,
  sudamericana: CONMEBOL_CUPS
};
var ENDS = {
  seriea: "2027-06-30",
  coppaitalia: "2027-06-30",
  supercoppa: "2027-06-30",
  copadelrey: "2027-06-30",
  supercopa: "2027-06-30"
};
var VOUCHED = {
  argprimera: { on: "2026-12-29", by: "https://www.clarosports.com/us/cuanto-cuesta-ver-futbol-internacional-desde-ee-uu-en-espanol/" },
  brasileirao: { on: "2026-12-29", by: "https://www.goal.com/en-us/news/watch-live-stream-brasileirao-soccer/blt3b329dda1f01d285" },
  libertadores: { on: "2026-12-29", by: "https://www.tudn.com/futbol/copa-libertadores/copa-libertadores-2027-cuando-es-y-donde-ver-el-sorteo-de-fases-preliminares" },
  sudamericana: { on: "2026-12-29", by: "https://www.tudn.com/futbol/copa-libertadores/copa-libertadores-2027-cuando-es-y-donde-ver-el-sorteo-de-fases-preliminares" },
  superlig: { on: "2026-12-29", by: "https://www.fubo.tv/news/soccer/turkish-super-lig/what-channel-is-turkish-super-lig-on/" },
  primeira: { on: "2026-12-29", by: "https://news.agencymargot.com/465994-bein-sports-acquires-exclusive-us-media-rights-to-liga-portugal-strengthening-its-position-as-the-home-of-global-soccer" },
  l909: { on: "2026-12-29", by: "https://www.revolutionsoccer.net/news/onefootball-becomes-the-new-home-of-mls-next-pro-matches-in-2026" }
};
var US = {
  country: "us",
  name: "United States",
  place: "the U.S.",
  season: "2026-27",
  reviewedOn: "2026-12-29",
  voices: ["en", "es"],
  perGame: true,
  named: [],
  noListing: "No U.S. listing yet",
  usual: "This competition's usual U.S. home.",
  providers: PROVIDERS3,
  carriedBy: CARRIED_BY3,
  // A streaming service that comes included with a package (ESPN+ with Hulu + Live TV, Fubo or DIRECTV) is still
  // watched in its own app, signed in with that package, so the button keeps pointing at the service.
  ownApp: ["espn-plus", "bein-connect"],
  map: LEAGUE_ROUTES,
  // Liga MX sells its U.S. rights club by club. Checked December 22, 2026 for the Clausura 2027 against Telemundo's own
  // calendar (December 13), TelevisaUnivision's list of fourteen clubs and its weekly schedules, and FOX One's games.
  byClub: {
    ligamx: [
      { clubs: ["Chivas", "Tigres", "Ju\xE1rez"], match: /guadalajara|chivas|tigres|juarez/, routes: [every("peacock"), split("telemundo"), split("universo")] },
      { clubs: ["Necaxa"], match: /necaxa/, routes: [every("fox-deportes")] },
      // TelevisaUnivision has the other fourteen, and puts each game on ViX, on TUDN, or on both. CBS adds some in English.
      { clubs: [], match: /./, routes: [split("univision"), split("tudn"), some("univision-tv"), some("unimas"), some("golazo"), some("cbs-sports")] }
    ]
  },
  friendlies: [
    { label: "USA friendlies at home", covers: (home) => home === "usa", routes: [split("tnt"), split("tbs"), split("trutv"), some("telemundo"), some("universo")] },
    { label: "Mexico's friendlies", covers: (home, away) => home === "mexico" || away === "mexico", routes: [one("univision"), some("tudn")] }
  ],
  // Homes that the listings name game by game.
  alsoShown: ["ligamx", "nwsl", "wusl", "femenil", "l10", "l667"],
  ends: ENDS,
  vouched: VOUCHED
};

// src/data/rights/index.ts
var BOOKS = { us: US, ca: CA, mx: MX };
var COUNTRIES = ["us", "ca", "mx"];
function isCountry(value) {
  return typeof value === "string" && value in BOOKS;
}
function isVoice(value) {
  return value === "en" || value === "es" || value === "fr" || value === "any";
}

// src/data/watch.ts
init_define_import_meta_env();

// src/lib/time.ts
init_define_import_meta_env();

// src/lib/words.ts
init_define_import_meta_env();

// src/lib/french.ts
init_define_import_meta_env();
var PLURAL = /^(États-Unis|Pays-Bas|Philippines|Émirats|Bahamas|Bermudes|Comores|Fidji|Maldives|Seychelles|Îles|Samoa|Tonga)\b/;
var BARE = /^(Andorre|Anguilla|Antigua|Aruba|Bahreïn|Chypre|Cuba|Curaçao|Djibouti|Gibraltar|Guam|Haïti|Hong Kong|Israël|La |Macao|Madagascar|Malte|Maurice|Monaco|Montserrat|Oman|Porto Rico|Saint|Sao Tomé|Singapour|Tahiti|Taipei|Trinité|Zanzibar)/;
var MASCULINE = /^(Belize|Cambodge|Mexique|Mozambique|Suriname|Zimbabwe)\b/;
var VOWEL = /^[aeiouàâäæéèêëîïôöœùûü]/i;
function articleOf(country) {
  if (PLURAL.test(country)) return "les";
  if (BARE.test(country)) return "";
  if (VOWEL.test(country)) return "l'";
  if (MASCULINE.test(country)) return "le";
  return /^(RD Congo|Sierra Leone)\b/.test(country) || /^[^\s-]*e(?=[\s-]|$)/.test(country) ? "la" : "le";
}
var JOINED = {
  le: { le: "le ", la: "la ", "l'": "l'", les: "les ", "": "" },
  du: { le: "du ", la: "de la ", "l'": "de l'", les: "des ", "": "de " },
  au: { le: "au ", la: "\xE0 la ", "l'": "\xE0 l'", les: "aux ", "": "\xE0 " }
};
function tied(before, value, blank, isCountry3) {
  const found = /(^|[\s(])(en|de|à|le|du|au) $/i.exec(before);
  if (!found || !value) return before + value;
  const [start, word] = [before.slice(0, found.index + found[1].length), found[2].toLowerCase()];
  const large = (text) => new RegExp("^\\p{Lu}", "u").test(found[2]) ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  if (word === "en") {
    if (value.startsWith("les ")) return `${start}${large("aux ")}${value.slice(4)}`;
    return /^(Canada|Mexique)\b/.test(value) ? `${start}${large("au ")}${value}` : before + value;
  }
  if (word in JOINED && (blank === "team" || blank === "other" || blank === "leader" || blank === "name")) {
    const joined = JOINED[word][isCountry3(value) ? articleOf(value) : ""];
    return joined === "de " || joined === "\xE0 " ? tied(`${start}${large(joined)}`, value, blank, isCountry3) : joined ? `${start}${large(joined)}${value}` : start + value;
  }
  if (word === "le" || word === "du" || word === "au") return before + value;
  if (value.startsWith("Le ") && blank !== "player") return `${start}${large(word === "de" ? "du " : "au ")}${value.slice(3)}`;
  return word === "de" && VOWEL.test(value) ? `${start}${large("d'")}${value}` : before + value;
}
var smoothFrench = (text) => text.replace(/([^\s\d:]):(?=\s)/g, "$1\xA0:").replace(/ (?=[:»])/g, "\xA0").replace(/« /g, "\xAB\xA0").replace(/(^|[^.])\.\.(?!\.)/g, "$1.");

// src/lib/words.ts
var LOCALES = { en: "en-US", es: "es-MX", fr: "fr-CA" };
var isLanguage = (value) => typeof value === "string" && Object.hasOwn(LOCALES, value);
var languageOf = (value) => isLanguage(value) ? value : "en";
var current = "en";
var speech = null;
var tooEarly = [];
var ready = false;
function speak(language2, words = null) {
  current = language2;
  speech = words;
  ready = true;
}
function language() {
  return current;
}
function locale() {
  return LOCALES[current];
}
var isCountry2 = (name) => Object.values(speech?.names.countries ?? {}).includes(name.replace(/ (U\d{2}|\(F\))/g, ""));
var fill = (text, values) => values ? text.split(/(\{\w+\})/).reduce((out, part) => {
  if (!/^\{\w+\}$/.test(part)) return out + part;
  const value = String(values[part.slice(1, -1)] ?? "");
  return current === "fr" ? tied(out, value, part.slice(1, -1), isCountry2) : out + value;
}, "") : text;
var smooth = (text) => current === "fr" ? smoothFrench(text) : text.replace(/\blas (?=1:\d\d)/g, "la ").replace(/\.m\.\.(?!\.)/g, ".m.");
var single = (n) => current === "fr" ? Math.abs(n) < 2 : n === 1;
var english = (phrase) => phrase.replace(/\|[\w ]+$/, "");
function t(phrase, values) {
  if (!ready) tooEarly.push(phrase);
  const own = speech?.phrases[phrase];
  return typeof own === "string" ? smooth(fill(own, values)) : fill(english(phrase), values);
}
var labelled = (label, text) => `${label}${current === "fr" ? "\xA0" : ""}: ${text}`;
function tn(n, one2, many, values) {
  const own = speech?.phrases[many];
  const blanks = { n: number(n), ...values };
  return Array.isArray(own) ? smooth(fill(own[single(n) ? 0 : 1], blanks)) : fill(english(n === 1 ? one2 : many), blanks);
}
function count(n, one2, many = `${one2}s`) {
  const own = speech?.things[one2];
  return `${number(n)} ${own ? own[single(n) ? 0 : 1] : n === 1 ? one2 : many}`;
}
function said(text) {
  const own = speech?.phrases[text];
  return typeof own === "string" ? smooth(own) : text;
}
function nameFor(kind, key) {
  const list = speech?.names[kind];
  return list && Object.hasOwn(list, key) ? list[key] : void 0;
}
function number(n) {
  return n.toLocaleString(locale());
}
function orList(names) {
  if (names.length < 2) return names.join("");
  const last = names[names.length - 1];
  const or = { en: "or", es: /^h?o/i.test(last) ? "u" : "o", fr: "ou" }[current];
  return `${names.slice(0, -1).join(", ")} ${or} ${last}`;
}
function andList(names) {
  if (names.length < 2) return names.join("");
  const last = names[names.length - 1];
  const and = { en: "and", es: /^h?i(?![aeo])/i.test(last) ? "e" : "y", fr: "et" }[current];
  return `${names.slice(0, -1).join(", ")} ${and} ${last}`;
}
function capital(text) {
  return text.charAt(0).toLocaleUpperCase(locale()) + text.slice(1);
}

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
var SAME = {
  "America/Argentina/Buenos_Aires": "America/Buenos_Aires",
  "Asia/Kolkata": "Asia/Calcutta",
  "Europe/Kyiv": "Europe/Kiev"
};
function isZone(value) {
  if (typeof value !== "string" || !value) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
var LISTED = new Map([...UNITED_STATES, ...CANADA, ...MEXICO, ...ELSEWHERE.flatMap(([, rows]) => rows)]);
var labelOf = (id, label) => nameFor("zones", id) ?? label;
function cityOf(zone2) {
  const id = SAME[zone2] ?? zone2;
  const label = LISTED.get(id);
  if (label) return labelOf(id, label).replace(/^.* · /, "").replace(/, .*$/, "");
  const city = zone2.slice(zone2.lastIndexOf("/") + 1).replace(/_/g, " ");
  return nameFor("zones", `city ${city}`) ?? city;
}
function hasShortName(zone2) {
  return [...UNITED_STATES, ...CANADA].some(([id]) => id === zone2) || SHORT_NAMES.test(zone2);
}
var SHORT_NAMES = /^(US|Canada)\/|^America\/(Detroit|Kentucky\/|Indiana\/|Indianapolis|Louisville|Menominee|North_Dakota\/|Boise|Juneau|Sitka|Metlakatla|Yakutat|Nome|Montreal|Moncton|Glace_Bay|Goose_Bay|Iqaluit|Thunder_Bay|Nipigon|Rainy_River|Rankin_Inlet|Resolute|Yellowknife|Inuvik|Cambridge_Bay)/;

// src/lib/time.ts
function phoneZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
  } catch {
    return "America/New_York";
  }
}
var zone = phoneZone();
function letters(at, timeZone) {
  const parts = formatter(timeZone, "letters", { timeZoneName: "short" }, "en-US").formatToParts(at);
  const short = parts.find((p) => p.type === "timeZoneName")?.value ?? "";
  return /^(GMT|UTC)[+-]/.test(short) || language() !== "en" && !hasShortName(timeZone) ? "" : short;
}
var FRENCH_LETTERS = { E: "HE", C: "HC", M: "HR", P: "HP", A: "HA", N: "HT" };
var lettersShown = (short) => language() === "fr" ? FRENCH_LETTERS[/^([ECMPAN])[SD]T$/.exec(short)?.[1] ?? ""] ?? "" : short;
function zoneName(now = /* @__PURE__ */ new Date(), timeZone = zone) {
  const short = letters(now, timeZone);
  const words = nameFor("zones", short || `time ${timeZone}`);
  return words ?? (short || t("{city} time", { city: cityOf(timeZone) }));
}
var DAY_MS = 24 * 60 * 60 * 1e3;
function parseUtc(iso) {
  return new Date(iso);
}
var formatters = /* @__PURE__ */ new Map();
function formatter(timeZone, kind, options, tongue2 = locale()) {
  const key = `${kind}|${timeZone}|${tongue2}`;
  let made = formatters.get(key);
  if (!made) {
    made = new Intl.DateTimeFormat(tongue2, { timeZone, ...options });
    formatters.set(key, made);
  }
  return made;
}
var tidy = (text) => text.replace(/[\u00a0\u202f]/g, " ").replace(/([ap])\. ?m\./, "$1.m.");
var bare = (text) => language() === "fr" ? tidy(text).replace(/^1 /, "1er ") : tidy(text).replace(/\./g, "");
var frenchClock = (time24) => {
  const [hour, minute] = time24.split(":");
  return `${Number(hour)}\xA0h${minute === "00" ? "" : `\xA0${minute}`}`;
};
function formatKickoff(iso, timeZone = zone) {
  const date = parseUtc(iso);
  const weekday = bare(formatter(timeZone, "weekday", { weekday: "short" }).format(date));
  const monthDay = bare(formatter(timeZone, "monthDay", { month: "short", day: "numeric" }).format(date));
  const time24 = formatter(timeZone, "time24", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, "en-GB").format(date);
  const clock = language() === "fr" ? frenchClock(time24) : tidy(formatter(timeZone, "clock", { hour: "numeric", minute: "2-digit", hour12: true }).format(date));
  return {
    /** "7:30 AM EST", "19 h 30 HE". */
    time: language() === "en" ? tidy(formatter(timeZone, "time", { hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(date)) : [clock, lettersShown(letters(date, timeZone))].filter(Boolean).join(" "),
    /** The same without the time zone, for tight spots. */
    clock,
    /** "19:30", for sorting and for the parts of a day. */
    time24,
    /** "Sat, Dec 26", or "sáb 26 dic", small so it fits inside a sentence. */
    day: language() === "en" ? `${weekday}, ${monthDay}` : `${weekday} ${monthDay}`,
    monthDay,
    dateKey: formatter(timeZone, "dateKey", { year: "numeric", month: "2-digit", day: "2-digit" }, "en-CA").format(date),
    weekday
  };
}
function longDay(day) {
  return firstOf(formatter("UTC", "longDay", { month: "long", day: "numeric", year: "numeric" }).format(/* @__PURE__ */ new Date(`${day}T12:00:00Z`)));
}
var firstOf = (text) => language() === "fr" ? text.replace(/^1 /, "1er ") : text;
function monthAndDay(day) {
  return firstOf(formatter("UTC", "monthAndDay", { month: "long", day: "numeric" }).format(/* @__PURE__ */ new Date(`${day}T12:00:00Z`)));
}
var MATCH_LENGTH_MS = 2.5 * 60 * 60 * 1e3;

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
  // Germany
  163: "BMG",
  173: "RBL",
  169: "SGE",
  192: "KOE",
  // Canadian Premier League. The data source still calls the first one York United, its name until 2025.
  2623: "ITO",
  27461: "SUP",
  // Women's national teams
  1718: "USA",
  1729: "MEX",
  1717: "CAN",
  1721: "ENG",
  1736: "ESP",
  1726: "BRA"
};
var COLORS = {
  // Countries
  2384: "#0A3161",
  16: "#006847",
  5529: "#D80621",
  26: "#75AADB",
  6: "#FFDC02",
  10: "#FFFFFF",
  9: "#C60B1E",
  2: "#002654",
  27: "#C8102E",
  25: "#FFFFFF",
  768: "#0066BC",
  1118: "#F36C21",
  8: "#FCD116",
  7: "#5CBFEB",
  12: "#0B2A8A",
  17: "#CD2E3A",
  31: "#C1272D",
  // Spain
  541: "#FFFFFF",
  529: "#004D98",
  530: "#CB3524",
  543: "#00954C",
  531: "#EE2523",
  536: "#D5001C",
  533: "#FFE667",
  532: "#EE7623",
  548: "#0067B1",
  // England
  33: "#DA291C",
  40: "#C8102E",
  42: "#EF0107",
  50: "#6CABDD",
  49: "#034694",
  47: "#132257",
  34: "#241F20",
  66: "#670E36",
  45: "#003399",
  51: "#0057B8",
  52: "#1B458F",
  63: "#1D428A",
  65: "#DD0000",
  36: "#121212",
  35: "#DA291C",
  55: "#E30613",
  746: "#EB172B",
  64: "#F5A12D",
  57: "#3A64A3",
  1346: "#77BBFF",
  1837: "#D71920",
  48: "#7A263A",
  39: "#FDB913",
  41: "#D71920",
  44: "#6C1D45",
  71: "#FFF200",
  54: "#0033A0",
  62: "#EE2737",
  72: "#1D5BA4",
  60: "#122F67",
  70: "#E11B22",
  // MLS
  9568: "#F7B5CD",
  1605: "#00245D",
  1616: "#121212",
  1604: "#6CACE4",
  1602: "#ED1E36",
  1595: "#5D9741",
  1608: "#80000A",
  1617: "#00482B",
  1613: "#FFF200",
  1599: "#071B2C",
  2242: "#FE5000",
  1598: "#633492",
  16489: "#00B140",
  18310: "#1A85C8",
  9569: "#ECE83A",
  25484: "#1C4FA1",
  20787: "#DD004A",
  1607: "#7CCDEF",
  1610: "#862633",
  1615: "#121212",
  1597: "#BF0D3E",
  1600: "#FF6B00",
  1612: "#8CD2F4",
  1609: "#CE0E2D",
  1606: "#B30838",
  1596: "#0067B1",
  1611: "#91B0D5",
  1601: "#B81137",
  1603: "#00245E",
  1614: "#0033A1",
  // France, Germany, Italy
  85: "#004170",
  81: "#2FAEE0",
  80: "#14387F",
  91: "#E51B22",
  79: "#E01E13",
  84: "#C8102E",
  157: "#DC052D",
  165: "#FDE100",
  168: "#E32221",
  173: "#DD0741",
  169: "#E1000F",
  172: "#E32219",
  163: "#00924A",
  175: "#0A3F86",
  174: "#004D9D",
  182: "#EB1923",
  162: "#1D9053",
  192: "#ED1C24",
  496: "#000000",
  489: "#FB090B",
  505: "#010E80",
  492: "#12A0D7",
  497: "#8E1F2F",
  487: "#87D8F7",
  499: "#1E71B8",
  502: "#482E92",
  500: "#A21C26",
  895: "#1E4C9A",
  // Liga MX
  2287: "#FFDD00",
  2278: "#CD1731",
  2295: "#00529F",
  2286: "#0C2340",
  2279: "#F9B233",
  2282: "#00285E",
  2281: "#DA1A32",
  2283: "#B2001F",
  2289: "#00773D",
  2292: "#1D3F94",
  2285: "#00823C",
  2280: "#C8102E",
  2288: "#D81E2C",
  2290: "#1A2F6B",
  2291: "#0A4EA2",
  2314: "#D4002A",
  2298: "#77BC1F",
  2312: "#8A1538",
  // Saudi Arabia, Netherlands, Portugal, Scotland, Turkey
  2939: "#F9D616",
  2932: "#1552A0",
  2938: "#F5C400",
  2929: "#00703C",
  194: "#D2122E",
  197: "#ED1C24",
  209: "#E2001A",
  211: "#D8151D",
  212: "#00428C",
  228: "#008057",
  247: "#16973B",
  257: "#1B458F",
  645: "#A90432",
  611: "#002D72",
  549: "#121212",
  // Argentina, Brazil
  451: "#103F79",
  435: "#E2231A",
  436: "#5FB6E8",
  453: "#D8121D",
  460: "#0C2C6A",
  127: "#C52613",
  121: "#006437",
  131: "#121212",
  126: "#E30613",
  128: "#121212",
  124: "#870A28",
  120: "#121212",
  133: "#121212",
  130: "#0D80BF",
  119: "#D3001C",
  135: "#003DA5",
  1062: "#121212",
  // Canadian Premier League
  3830: "#DC4405",
  2619: "#DA291C",
  10169: "#C8102E",
  2622: "#582C83",
  2621: "#41B6E6",
  2623: "#1B4F8A",
  // NWSL
  18450: "#202121",
  3003: "#9BCDE4",
  16487: "#62CBC9",
  3005: "#EDE939",
  3e3: "#633492",
  18451: "#21C6D9",
  3001: "#971D1F",
  3002: "#14347B",
  2997: "#41B6E6",
  2998: "#FF6B00",
  2999: "#01426A",
  3004: "#FDB71A",
  16488: "#C5B4E3",
  22943: "#051C2C"
};
var SAME_COLOR = {
  1718: 2384,
  1729: 16,
  1717: 5529,
  1721: 10,
  1736: 9,
  1726: 6,
  1918: 529,
  15224: 541,
  1910: 530,
  1853: 49,
  1850: 42,
  1854: 50,
  4898: 33,
  1847: 40,
  4899: 47,
  14219: 66,
  14884: 2279,
  14868: 2287,
  14876: 2278,
  14879: 2282,
  14881: 2292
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
  ["Canada", "canpl", [[3830, "Forge FC", "forge"], [2619, "Cavalry FC", "cavalry"], [10169, "Atl\xE9tico Ottawa", "atletico ottawa|ottawa"], [2622, "Pacific FC", "pacific"], [2621, "HFX Wanderers", "halifax"], [20881, "Vancouver FC"], [2623, "Inter Toronto", "inter toronto fc|york united|york"], [27461, "Supra du Qu\xE9bec", "supra|fc supra|quebec"]]]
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
  const add = (country, leagueId, women, [id, name, also]) => out.push({ id: String(id), name, country, leagueId, also: also ? also.split("|") : [], women, rank: out.length, code: CODES[id], color: COLORS[SAME_COLOR[id] ?? id] });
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
function isMappedProviderId(providerId) {
  return providerId in PROVIDER_LEAGUE;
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
function registerLeagues(leagues3) {
  let changed = false;
  for (const l of leagues3) {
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
registerLeagues([{ id: "l909", name: "MLS NEXT Pro", shortName: "MLS NEXT Pro", accent: ACCENTS[909 % ACCENTS.length], providerId: "909", country: "USA", kind: "League" }]);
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
  const side2 = /^(.*\S)\s+W$/.exec(raw.trim());
  if (side2) return { name: `${side2[1]} ${mexican ? "Femenil" : "Women"}`, women: true };
  return { name: raw, women: /\s(Women|Femenil)$/.test(raw) || void 0 };
}
var REGISTRY_KEY2 = "sfp.teamRegistry.v1";
var REGISTRY_CAP = 600;
var isFeedId = (id) => /^t\d+$/.test(id);
var restored = false;
function compact(t2) {
  const out = {};
  for (const [k, v] of Object.entries(t2)) {
    if (v !== "" && v !== void 0 && v !== null) out[k] = v;
  }
  return out;
}
function registerTeams(teams3) {
  let changed = false;
  for (const given of teams3) {
    const existing = byProviderId.get(given.providerId);
    const famous = FAMOUS_BY_ID.get(given.providerId);
    const t2 = isFeedId(given.id) ? { ...given, ...friendlyName(given.providerId, given.name, given.leagueId === "femenil" || given.country === "Mexico"), shortName: famous?.code ?? given.shortName, color: famous?.color ?? given.color, country: given.country || (famous?.country ?? "") } : given;
    const settled = isHomeLeague(t2.leagueId) || t2.leagueId === "national";
    const leagueId = settled ? t2.leagueId : existing && existing.leagueId !== "other" ? existing.leagueId : famous?.leagueId ?? "other";
    let merged;
    if (!existing) merged = isFeedId(t2.id) ? { ...t2, leagueId } : t2;
    else if (!isFeedId(existing.id)) merged = { ...t2, ...existing, leagueId: settled ? t2.leagueId : existing.leagueId, followable: true };
    else merged = { ...existing, ...compact(t2), id: existing.id, leagueId };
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
    const dynamic2 = [...byId.values()].filter((t2) => isFeedId(t2.id)).slice(-REGISTRY_CAP);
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
    color: f.color ?? "#17643F",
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

// src/data/watch.ts
var book = BOOKS.us;
function setCountry(country) {
  book = BOOKS[country];
}
function currentBook() {
  return book;
}
var picked = null;
function setVoice(choice) {
  picked = choice;
}
function voiceNow() {
  if (picked && (picked === "any" || book.voices.includes(picked))) return picked;
  return book.voices.includes(language()) ? language() : "en";
}
function namesChannels(leagueId) {
  return book.perGame || book.named.includes(leagueId);
}
function placeName() {
  return said(book.place);
}
var byId2 = new Map(COUNTRIES.map((c) => [c, new Map(BOOKS[c].providers.map((p) => [p.id, p]))]));
function providerOf(id) {
  return byId2.get(book.country).get(id);
}
var carriersOf = (id) => book.carriedBy[id] ?? [];
var plainName = (teamId) => (getTeam(teamId)?.name ?? "").normalize("NFD").replace(new RegExp("\\p{Mn}", "gu"), "").toLowerCase();
function usualRoutes(fixture) {
  if (/^friendl/i.test(fixture.leagueName)) return book.friendlies.find((f) => f.covers(plainName(fixture.homeTeamId), plainName(fixture.awayTeamId)))?.routes ?? [];
  const clubs = book.byClub[fixture.leagueId];
  if (clubs) return clubs.find((c) => c.match.test(plainName(fixture.homeTeamId)))?.routes ?? clubs[clubs.length - 1].routes;
  const routes = book.map[fixture.leagueId] ?? [];
  const last = book.ends[fixture.leagueId];
  return last && fixture.kickoffUtc.slice(0, 10) > last ? routes.map(({ id }) => some(id)) : routes;
}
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
  "telemundo deportes ahora": "telemundo-ahora",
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
  "bein sports en espa\xF1ol": "bein",
  "bein sports connect": "bein-connect",
  "bein connect": "bein-connect",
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
  "fubo sports": "fubo",
  // Canada
  tsn: "tsn",
  "tsn premium": "tsn-plus",
  "tsn+": "tsn-plus",
  sportsnet: "sportsnet",
  "sportsnet+": "sportsnet",
  onesoccer: "onesoccer",
  rds: "rds",
  // Mexico
  "vix premium": "univision",
  "disney+": "disney-plus",
  "disney+ premium": "disney-plus",
  "canal 5": "canal5",
  "azteca 7": "azteca7",
  "claro sports": "claro-sports",
  "sky sports": "sky-mx"
};
function broadcastFromListing(name) {
  const clean = name.trim();
  if (!clean) return null;
  if (/^TSN ?[1-5](\/[1-5])*$/i.test(clean)) return { id: "tsn", name: clean.toUpperCase().replace(" ", "") };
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
var spokenIn = (d) => d.es ? "es" : d.fr ? "fr" : "en";
function tongueFor(provider, leagueId) {
  return { es: provider?.es || leagueId !== void 0 && provider?.esIn?.includes(leagueId) || void 0, fr: provider?.fr };
}
function tongueOf(d) {
  return d.es ? ` (${t("Spanish|audio")})` : d.fr ? ` (${t("French|audio")})` : "";
}
var inTheirs = (d) => {
  const voice = voiceNow();
  return voice !== "en" && (spokenIn(d) === voice || voice === "es" && Boolean(d.both));
};
var foreign = (d) => spokenIn(d) !== "en" && voiceNow() !== "any" && !inTheirs(d);
var tongue = (d) => inTheirs(d) ? "" : tongueOf(d);
function reach(id, owned) {
  if (owned.has(id)) return { owned: true };
  const carrier = carriersOf(id).find((c) => owned.has(c));
  return carrier ? { owned: true, via: providerOf(carrier) } : { owned: false };
}
function noteFor(d) {
  return (d.usual ? `${t("Usually here. Not confirmed for this game.")} ` : "") + tongueNote(d) + whatItTakes(d);
}
function tongueNote(d) {
  return d.both ? `${t("Commentary in English or Spanish.")} ` : d.es ? `${t("Spanish-language.")} ` : d.fr ? `${t("French-language.")} ` : "";
}
function whatItTakes(d) {
  if (d.some) return t("Shows some games of this competition. Not confirmed for this one.");
  if (d.kind === "free") return t("No subscription needed.");
  if (d.owned && d.via && inOwnApp(d.id)) {
    return t("Included with {package}, which you marked as yours. Watch in the {app} app, signed in with {package}.", { package: d.via.shortName, app: d.shortName.replace("+", "") });
  }
  if (d.owned && d.via) return t("On {package}, which you marked as yours. We can't check your account.", { package: d.via.shortName });
  if (d.owned) return t("On a service you marked as yours. We can't check your account.");
  if (d.carriers?.length) {
    const list = andList(d.carriers);
    return d.kind === "linear" ? t("A TV channel. Carried by {list}.", { list }) : t("Not in your apps. Also inside {list}.", { list });
  }
  if (d.id === "other-tv") return t("Named in the listing for this game. We don't know this outlet well enough to say what it costs.");
  return d.kind === "linear" ? t("A TV channel. Needs an antenna or a TV package.") : t("Not in your apps.");
}
function plan(fixture, subscribed) {
  const owned = new Set(subscribed);
  const listed = namesChannels(fixture.leagueId) && Boolean(fixture.broadcasts?.length);
  let routes;
  if (listed) {
    routes = fixture.broadcasts.map((b) => ({ id: b.id, name: b.name, page: b.page }));
    if (fixture.leagueId === "epl" && routes.some((r) => r.id === "nbc") && !routes.some((r) => r.id === "peacock")) {
      routes.push({ id: "peacock" });
    }
    const spoken = (id) => tongueFor(providerOf(id), fixture.leagueId).es;
    const english2 = fixture.broadcasts.some((b) => b.by) && !routes.some((r) => spoken(r.id));
    for (const r of usualRoutes(fixture)) if ((r.every || r.some && english2 && spoken(r.id)) && !routes.some((x) => x.id === r.id)) routes.push(r);
  } else {
    routes = usualRoutes(fixture);
  }
  const unsure = !listed && book.perGame;
  const availability = routes.length ? availabilityFor(fixture.status) : "unknown";
  const seen = /* @__PURE__ */ new Set();
  const destinations = [];
  for (const route of routes) {
    const key = route.id === "other-tv" ? `other:${route.name}` : route.id;
    if (seen.has(key)) continue;
    seen.add(key);
    const provider = providerOf(route.id);
    const { es, fr } = tongueFor(provider, fixture.leagueId);
    const how = route.id === "other-tv" ? { owned: false } : reach(route.id, owned);
    const number2 = provider ? route.name : void 0;
    const dest = {
      id: route.id,
      name: said(number2 ?? provider?.name ?? route.name ?? "TV"),
      shortName: said((how.owned ? number2 : void 0) ?? provider?.shortName ?? route.name ?? "TV"),
      url: provider?.url ?? "https://www.google.com/search?q=" + encodeURIComponent(`${route.name ?? ""} live stream`),
      app: provider?.app,
      page: route.page,
      kind: provider?.kind ?? "linear",
      availability,
      note: "",
      owned: how.owned && !route.some,
      via: how.owned && how.via && !route.some ? { id: how.via.id, shortName: said(how.via.shortName), url: how.via.url, app: how.via.app, channelApps: how.via.channelApps } : void 0,
      carriers: carriersOf(route.id).map((c) => said(providerOf(c)?.shortName ?? c)),
      es,
      fr,
      both: provider?.both?.includes(fixture.leagueId),
      antenna: provider?.antenna,
      some: route.some,
      usual: unsure && !route.some && !route.split && !route.every || void 0,
      listed: listed && !route.some && !route.every
    };
    dest.note = noteFor(dest);
    destinations.push(dest);
  }
  const rank = (d) => (d.some ? 6 : d.owned && !foreign(d) ? d.kind === "linear" ? 1 : 0 : d.kind === "free" && !foreign(d) ? 2 : d.owned ? 3 : foreign(d) ? 5 : 4) - (inTheirs(d) ? d.owned ? 2 : 0.5 : 0);
  const ordered = destinations.map((d, i) => ({ d, i })).sort((a, b) => rank(a.d) - rank(b.d) || a.i - b.i).map((x) => x.d);
  const splitIds = listed ? [] : routes.filter((r) => r.split).map((r) => r.id);
  return { destinations: ordered, listed, splitIds };
}
var UNKNOWN = (fixture) => ({
  id: "unknown",
  name: t("Unknown"),
  shortName: t("Unknown"),
  url: "https://www.google.com/search?q=" + encodeURIComponent(t("{competition} where to watch", { competition: fixture.leagueName })),
  kind: "subscription",
  availability: "unknown",
  note: t("No channel or app in {place} has been listed for this game yet.", { place: placeName() })
});
function destinationsForFixture(fixture, subscribed) {
  const { destinations } = plan(fixture, subscribed);
  return destinations.length ? destinations : [UNKNOWN(fixture)];
}
function sureDestinations(fixture) {
  const { destinations, splitIds } = plan(fixture, []);
  return destinations.filter((d) => !d.some && !d.usual && !splitIds.includes(d.id));
}
function sureOutlets(fixture, most = 4) {
  const access2 = accessFor(fixture, []);
  if (access2.state === "unknown") return "";
  if (access2.state === "pending") return access2.where;
  return [...new Set(sureDestinations(fixture).map((d) => d.shortName + tongueOf(d)))].slice(0, most).join(", ");
}
function doorOf(d, mine) {
  if (!mine) return { shortName: d.shortName, url: d.url };
  const inside = d.via && !d.via.channelApps && !inOwnApp(d.id) ? d.via : null;
  return inside ? { shortName: inside.shortName, url: inside.app ?? inside.url } : { shortName: d.shortName, url: d.app ?? d.url, page: d.page };
}
function access(state, destination, label, where = destination.shortName, either = false) {
  const door = doorOf(destination, state === "owned" || state === "free");
  return { state, destination, label, openName: door.shortName, openUrl: door.url, gameUrl: door.page, where, either, usual: false };
}
var mineLabel = (service) => t("In your apps \xB7 {service}", { service });
var freeLabel = (service) => t("Free on {service}", { service });
function accessFor(fixture, subscribed, { trusting = false } = {}) {
  const { destinations, splitIds } = plan(fixture, subscribed);
  if (destinations.length === 0) {
    return access("unknown", UNKNOWN(fixture), said(book.noListing), t("not confirmed yet"));
  }
  const every2 = destinations.filter((d) => !d.some);
  const options = every2.filter((d) => splitIds.includes(d.id));
  const certain = every2.filter((d) => !options.includes(d));
  const settled = certain.some((d) => d.owned || d.kind === "free") || certain.length > 0 && !options.some((d) => d.owned);
  const full = settled ? certain : every2;
  if (options.length && !settled) {
    const names = options.map((d) => d.shortName);
    const either = orList(names.slice(0, 3));
    const two = orList(names.slice(0, 2));
    if (options.every((d) => d.owned)) {
      const whole = options.find((d) => !d.via && options.every((x) => x === d || x.via?.id === d.id));
      if (whole) return access("owned", whole, mineLabel(whole.shortName), whole.shortName);
      const carrier = options[0].via?.shortName;
      const sameCarrier = Boolean(carrier) && options.every((d) => d.via?.shortName === carrier);
      return access("owned", options[0], mineLabel(sameCarrier ? carrier : two), sameCarrier ? t("{channel} (on {package})", { channel: either, package: carrier }) : either, true);
    }
    const first = options.find((d) => d.owned) ?? options[0];
    if (!namesChannels(fixture.leagueId)) return access("pending", first, two, either, true);
    return access("pending", first, t("{either} \xB7 not set yet", { either: two }), t("{either} (channel not set yet)", { either }), true);
  }
  const usual = trusting ? [] : full.filter((d) => d.usual);
  const firm = trusting ? full : full.filter((d) => !d.usual);
  if (usual.length && !firm.some((d) => (d.owned || d.kind === "free") && !foreign(d)) && (usual.some((d) => d.kind === "free") || !firm.some((d) => !foreign(d)))) {
    const home = usual.find((d) => d.owned) ?? usual[0];
    const service = home.shortName + tongue(home);
    return { ...access("pending", home, t("Usually on {service}", { service }), t("{service} (not confirmed)", { service })), usual: true };
  }
  const whereOf2 = (d) => {
    const blanks = { channel: d.shortName, package: d.via?.shortName ?? "" };
    return (d.via ? inOwnApp(d.id) ? t("{channel} (with {package})", blanks) : t("{channel} (on {package})", blanks) : d.shortName) + tongue(d);
  };
  const mine = firm.find((d) => d.owned && !foreign(d)) ?? null;
  if (mine) return access("owned", mine, mineLabel(mine.shortName + tongue(mine)), whereOf2(mine));
  const free = firm.find((d) => d.kind === "free" && !foreign(d));
  if (free) return access("free", free, freeLabel(free.shortName + tongue(free)), free.shortName + tongue(free));
  const mineOther = firm.find((d) => d.owned);
  if (mineOther) return access("owned", mineOther, mineLabel(mineOther.shortName + tongue(mineOther)), whereOf2(mineOther));
  const freeOther = firm.find((d) => d.kind === "free");
  if (freeOther) return access("free", freeOther, freeLabel(freeOther.shortName + tongue(freeOther)), whereOf2(freeOther));
  const need = firm.find((d) => inTheirs(d) && d.kind !== "linear") ?? firm.find(inTheirs) ?? firm.find((d) => !foreign(d) && d.kind !== "linear") ?? firm.find((d) => !foreign(d)) ?? firm[0];
  if (!need) {
    return access("unknown", UNKNOWN(fixture), said(book.noListing), t("not confirmed yet"));
  }
  if (need.id === "other-tv") return access("missing", need, t("On {channel}", { channel: need.shortName }), whereOf2(need));
  return access("missing", need, t("Needs {service}", { service: need.shortName + tongue(need) }), whereOf2(need));
}
function listingNote(fixture) {
  const named = namesChannels(fixture.leagueId);
  if (named) {
    const read = fixture.broadcasts?.find((b) => b.by);
    if (read) {
      const who = read.by;
      return read.checked ? t("From the {who} schedule, read on {day}.", { who, day: monthAndDay(read.checked) }) : t("From the {who} schedule.", { who });
    }
    if (fixture.broadcasts?.length) return t("Listed for this game.");
  }
  const routes = usualRoutes(fixture);
  if (!routes.length) return "";
  const place = placeName();
  const usual = said(book.usual);
  if (!named) {
    if (routes.some((r) => r.split)) return t("These two share the competition in {place}, so check which one has this game.", { place });
    if (routes.every((r) => r.some)) return t("Only some games of this competition are shown in {place}. Check whether this is one of them.", { place });
    return `${usual} ${t("There is no list of channels game by game here yet, so check before kickoff.")}`;
  }
  if (routes.some((r) => r.split) && fixture.status === "scheduled") {
    const sure = routes.filter((r) => r.every).map((r) => said(providerOf(r.id)?.shortName ?? r.id));
    if (sure.length) return t("{app} has this game whatever happens. The TV channel usually comes about a week ahead.", { app: andList(sure) });
    return t("The broadcaster has not said which of these gets this game yet. That usually comes about a week ahead.");
  }
  if (routes.every((r) => r.some)) return t("Only some games of this competition are shown in {place}, and this one is not listed yet.", { place });
  const whole = routes.every((r) => r.every || r.some) ? routes.find((r) => r.every) : void 0;
  if (whole) return t("{app} has every game of this competition.", { app: said(providerOf(whole.id)?.name ?? whole.id) });
  return `${usual} ${fixture.status === "scheduled" ? t("The listing for this game is not out yet.") : t("No listing named a channel for this game.")}`;
}

// src/lib/alertText.ts
init_define_import_meta_env();

// src/lib/names.ts
init_define_import_meta_env();

// src/lib/text.ts
init_define_import_meta_env();
function countryName(name) {
  if (!name || /^(Guinea-Bissau|Timor-Leste)$/.test(name)) return name ?? "";
  const plain = name.replace(/-/g, " ").replace(/\bAnd\b/g, "and");
  return plain === "Congo DR" ? "DR Congo" : plain;
}

// src/lib/names.ts
var RULES = {
  es: {
    youth: (age) => ` Sub-${age}`,
    women: " Femenil",
    injury: (where) => `lesi\xF3n ${where}`,
    leagues: [
      [/^Super Cup\b/g, "Supercopa"],
      [/^League Cup\b/g, "Copa de la Liga"],
      [/^Cup\b/g, "Copa"],
      [/\bReserve League\b/g, "Liga de Reservas"],
      [/\b(1st|First) Division\b/g, "Primera Divisi\xF3n"],
      [/\b(2nd|Second) Division\b/g, "Segunda Divisi\xF3n"],
      [/\b(3rd|Third) Division\b/g, "Tercera Divisi\xF3n"],
      [/\bFriendlies\b/g, "Amistosos"],
      [/\bGroup\b/g, "Grupo"],
      [/\bPlay-offs\b/g, "Playoffs"],
      [/ - Promotion\b/g, " - Ascenso"],
      [/ - Relegation\b/g, " - Descenso"],
      [/\bQualification\b/g, "Clasificaci\xF3n"],
      [/( -)? Women\b(?!['’])/g, " Femenil"]
    ],
    groups: [
      [/\bEastern Conference\b|^East$/, "Conferencia Este"],
      [/\bWestern Conference\b|^West$/, "Conferencia Oeste"],
      [/\bChampionship (Round|Group)\b/, "Grupo por el t\xEDtulo"],
      [/\bRelegation (Round|Group)\b/, "Grupo por el descenso"],
      [/\bQualifying Round\b/, "Ronda de clasificaci\xF3n"],
      [/\bPlacement Group\b/, "Grupo de posiciones"],
      [/\bRegular season\b/i, "Temporada regular"],
      [/\bGroup Stage\b/, "Fase de grupos"],
      [/\bLeague ([A-D])\b/, "Liga $1"],
      [/\bGroup ([A-Z\d])\b/, "Grupo $1"],
      [/\bMain Round\b/, "Ronda principal"],
      [/\bOverall\b/, "Total"],
      [/\bQuadrangular\b/, "Cuadrangular"],
      [/^Ranking of third-placed teams$/, "Mejores terceros"]
    ]
  },
  fr: {
    youth: (age) => ` U${age}`,
    women: " (F)",
    injury: (where) => `blessure ${where}`,
    leagues: [
      [/^Super Cup\b/g, "Supercoupe"],
      [/^League Cup\b/g, "Coupe de la Ligue"],
      [/^Cup\b/g, "Coupe"],
      [/\bReserve League\b/g, "Ligue des r\xE9serves"],
      [/\b(1st|First) Division\b/g, "Premi\xE8re division"],
      [/\b(2nd|Second) Division\b/g, "Deuxi\xE8me division"],
      [/\b(3rd|Third) Division\b/g, "Troisi\xE8me division"],
      [/\bFriendlies\b/g, "Matchs amicaux"],
      [/\bGroup\b/g, "Groupe"],
      [/\bPlay-offs\b/g, "S\xE9ries \xE9liminatoires"],
      [/ - Promotion\b/g, " - Promotion"],
      [/ - Relegation\b/g, " - Rel\xE9gation"],
      [/\bQualification\b/g, "Qualifications"],
      [/( -)? Women\b(?!['’])/g, " f\xE9minine"]
    ],
    groups: [
      [/\bEastern Conference\b|^East$/, "Association de l'Est"],
      [/\bWestern Conference\b|^West$/, "Association de l'Ouest"],
      [/\bChampionship (Round|Group)\b/, "Groupe du titre"],
      [/\bRelegation (Round|Group)\b/, "Groupe de rel\xE9gation"],
      [/\bQualifying Round\b/, "Tour de qualification"],
      [/\bPlacement Group\b/, "Groupe de classement"],
      [/\bRegular season\b/i, "Saison r\xE9guli\xE8re"],
      [/\bGroup Stage\b/, "Phase de groupes"],
      [/\bLeague ([A-D])\b/, "Ligue $1"],
      [/\bGroup ([A-Z\d])\b/, "Groupe $1"],
      [/\bMain Round\b/, "Tour principal"],
      [/\bOverall\b/, "G\xE9n\xE9ral"],
      [/\bQuadrangular\b/, "Quadrangulaire"],
      [/^Ranking of third-placed teams$/, "Meilleurs troisi\xE8mes"]
    ]
  }
};
var rules = () => {
  const own = language();
  return own === "en" ? null : RULES[own];
};
var rewritten = (name, list) => list.reduce((out, [from, to]) => out.replace(from, to), name);
function sideName(source) {
  const own = rules();
  if (!own) return source;
  const [, base, age, women] = /^(.*?)(?: U-?(\d{2}))?( Women| Femenil| W)?$/.exec(source) ?? [source, source];
  const name = nameFor("teams", base) ?? nameFor("countries", countryName(base)) ?? base;
  return `${name}${age ? own.youth(age) : ""}${women ? own.women : ""}`;
}
function teamName(team) {
  return team ? sideName(team.name) : "";
}
function matchupOf(home, away) {
  return `${teamName(home) || t("Home")} ${t("vs")} ${teamName(away) || t("Away")}`;
}
var labels = /* @__PURE__ */ new Map();
function labelsOf(league) {
  const ruled = rules();
  if (!ruled) return [league.name, league.shortName];
  const key = `${language()}|${league.id}|${league.name}`;
  let made = labels.get(key);
  if (!made) {
    const own = nameFor("leagues", league.providerId ?? league.id)?.split("|");
    made = own ? [own[0], own[1] ?? own[0]] : [rewritten(league.name, ruled.leagues), rewritten(league.shortName, ruled.leagues)];
    labels.set(key, made);
  }
  return made;
}
var leagueOf = (league) => typeof league === "string" ? getLeague(league) : league;
function leagueName(league) {
  return labelsOf(leagueOf(league))[0];
}
function leagueShort(league) {
  return labelsOf(leagueOf(league))[1];
}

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
function whereWords(fixture, subscribed) {
  const access2 = accessFor(fixture, subscribed);
  return access2.state === "unknown" ? t("Check where to watch") : t("On {channel}", { channel: access2.where });
}
function alertWords(fixture, subscribed) {
  const home = getTeam(fixture.homeTeamId);
  const away = getTeam(fixture.awayTeamId);
  const where = whereWords(fixture, subscribed);
  return {
    title: t("{home} vs {away} in {minutes} min", { home: home?.shortName ?? t("Home"), away: away?.shortName ?? t("Away"), minutes: ALERT_LEAD_MINUTES }),
    body: `${leagueName(fixture.leagueId)}. ${where}.`,
    matchup: matchupOf(home, away),
    where
  };
}
function eveningWords() {
  return {
    title: t("Early game tomorrow"),
    titleMore: t("Early games tomorrow"),
    one: t("{time}: {matchup}. {where}.", { matchup: "{matchup}", time: "{time}", where: "{where}" }),
    more: t("Plus {n} more that morning.", { n: "{n}" })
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

// src/lib/cardArt.ts
init_define_import_meta_env();
var CARD = {
  pitch: "#0E3C29",
  green: "#17643F",
  paper: "#FBF8F0",
  sand: "#F3EFE4",
  ink: "#121813",
  muted: "#565E57",
  line: "#D3CEC0",
  amber: "#E5A62E",
  onPitchMuted: "rgba(251, 248, 240, 0.7)"
};

// src/lib/color.ts
init_define_import_meta_env();
var INK = "#121813";
function luminance(color) {
  const hex = color.trim().replace("#", "");
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function isLightColor(color) {
  const l = luminance(color);
  return l !== null && (l + 0.05) / (luminance(INK) + 0.05) > 1.05 / (l + 0.05);
}
function inkOn(color) {
  return isLightColor(color) ? INK : "#FFFFFF";
}

// src/lib/shareGame.ts
function gameShareUrl(fixture) {
  return `${SITE_URL}/game/${fixture.id}`;
}
var { paper: PAPER, amber: AMBER, onPitchMuted: MUTED } = CARD;

// src/lib/shareWeek.ts
init_define_import_meta_env();
function notListed() {
  const text = said(currentBook().noListing);
  return text.charAt(0).toLowerCase() + text.slice(1);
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
var outletsLine = (fixture) => t("Watch: {channel}", { channel: sureOutlets(fixture) || notListed() });
function whereLine(fixture, subscribed) {
  const access2 = accessFor(fixture, subscribed);
  if (access2.state === "unknown") return t("Watch: {channel}", { channel: notListed() });
  if (access2.state === "pending") return t("Watch: {channel}", { channel: access2.where });
  return t("Watch: {channel}", { channel: access2.destination.shortName + tongueOf(access2.destination) });
}
function fixtureToVevent(fixture, subscribed, now = /* @__PURE__ */ new Date(), live) {
  const matchup = matchupOf(getTeam(fixture.homeTeamId), getTeam(fixture.awayTeamId));
  const start = parseUtc(fixture.kickoffUtc);
  const link = live ? `${live.site}/game/${fixture.id}` : SITE_URL ? gameShareUrl(fixture) : "";
  const description = [
    subscribed ? whereLine(fixture, subscribed) : outletsLine(fixture),
    live ? t("This calendar follows kickoff and channel changes by itself.") : t("Channels and kickoffs can change. Check before the game."),
    ...link ? [link] : []
  ].join("\n");
  const off = fixture.status === "postponed" ? labelled(said(fixture.statusDetail ?? "Postponed"), "") : "";
  const noTime = fixture.statusDetail === "Time TBD";
  const lines = [
    "BEGIN:VEVENT",
    `UID:${fixture.id}@${UID_DOMAIN}`,
    `DTSTAMP:${stamp(now)}`,
    ...noTime ? [`DTSTART;VALUE=DATE:${stamp(start).slice(0, 8)}`] : [`DTSTART:${stamp(start)}`, "DURATION:PT2H"],
    `SUMMARY:${escapeIcs(`${off}${matchup} \xB7 ${leagueShort(fixture.leagueId)}${noTime ? ` \xB7 ${t("time to be confirmed")}` : ""}`)}`,
    ...fixture.venue ? [`LOCATION:${escapeIcs(fixture.venue)}`] : [],
    `DESCRIPTION:${escapeIcs(description)}`,
    ...link ? [`URL:${link}`] : [],
    "TRANSP:TRANSPARENT",
    // a game on TV does not make anyone "busy" at work
    "END:VEVENT"
  ];
  return lines.map(fold).join("\r\n");
}
function buildIcs(fixtures, subscribed, name = t("My Week"), now = /* @__PURE__ */ new Date(), live) {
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

// src/lib/widgetPlan.ts
init_define_import_meta_env();
function widgetGame(fixture, subscribed) {
  const home = getTeam(fixture.homeTeamId);
  const away = getTeam(fixture.awayTeamId);
  const access2 = accessFor(fixture, subscribed);
  const channel = access2.state === "unknown" ? "" : access2.usual ? t("Usually on {service}", { service: access2.destination.shortName }) : access2.either ? access2.where.replace(/ \(.*\)$/, "") : access2.destination.shortName;
  return {
    id: fixture.id,
    kickoff: fixture.kickoffUtc,
    home: teamName(home) || t("Home"),
    away: teamName(away) || t("Away"),
    league: leagueShort(fixture.leagueId),
    channel,
    mine: access2.state === "owned" || access2.state === "free",
    colors: [home?.color ?? "", away?.color ?? ""]
  };
}
var STILL_ON_MS = 3 * 60 * 60 * 1e3;

// src/services/apiFootball.ts
init_define_import_meta_env();

// src/data/womensWorldCup.ts
init_define_import_meta_env();
var SIDES = [
  ["BRA", "Brazil", 1726],
  ["NZL", "New Zealand", 1716],
  ["PRK", "North Korea", 21343],
  ["P1", ["Austria", "El Salvador"]],
  ["COL", "Colombia", 1737],
  ["DEN", "Denmark", 1779],
  ["ENG", "England", 1721],
  ["MAR", "Morocco", 14461],
  ["ESP", "Spain", 1736],
  ["AUS", "Australia", 1722],
  ["MWI", "Malawi", 22550],
  ["ARG", "Argentina", 1782],
  ["CAN", "Canada", 1717],
  ["CHN", "China", 1723],
  ["ITA", "Italy", 1748],
  ["P2", ["Venezuela", "South Africa"]],
  ["GER", "Germany", 1719],
  ["KOR", "South Korea", 1728],
  ["NOR", "Norway", 1724],
  ["P3", ["Haiti", "Ghana"]],
  ["FRA", "France", 1725],
  ["ISL", "Iceland", 1746],
  ["CMR", "Cameroon", 1738],
  ["JAM", "Jamaica", 1785],
  ["NED", "Netherlands", 1733],
  ["ALG", "Algeria", 18257],
  ["JPN", "Japan", 1720],
  ["MEX", "Mexico", 1729],
  ["USA", "USA", 1718],
  ["PHI", "Philippines", 17892],
  ["IRL", "Ireland", 14456],
  ["SWE", "Sweden", 1739]
];
var CUP_SIDES = new Map(SIDES.map(([code, name, id]) => [code, { code, names: typeof name === "string" ? [name] : name, id }]));
var CUP_GROUPS = Object.fromEntries("ABCDEFGH".split("").map((g, i) => [g, SIDES.slice(i * 4, i * 4 + 4).map(([code]) => code)]));
var CUP_CITIES = {
  RIO: { city: "Rio de Janeiro", stadium: "Maracan\xE3" },
  SAO: { city: "S\xE3o Paulo", stadium: "Neo Qu\xEDmica Arena" },
  BSB: { city: "Bras\xEDlia", stadium: "Man\xE9 Garrincha" },
  BHZ: { city: "Belo Horizonte", stadium: "Mineir\xE3o" },
  SSA: { city: "Salvador", stadium: "Arena Fonte Nova" },
  FOR: { city: "Fortaleza", stadium: "Arena Castel\xE3o" },
  REC: { city: "Recife", stadium: "Arena de Pernambuco" },
  POA: { city: "Porto Alegre", stadium: "Beira-Rio" }
};
var GAMES = [
  [1, "06-24T19:00", "A", "BRA", "NZL", "RIO"],
  [2, "06-25T23:00", "A", "PRK", "P1", "SSA"],
  [3, "06-25T16:00", "B", "COL", "DEN", "BSB"],
  [4, "06-25T19:00", "B", "ENG", "MAR", "SAO"],
  [5, "06-26T18:00", "C", "ESP", "AUS", "BHZ"],
  [6, "06-26T21:00", "C", "MWI", "ARG", "POA"],
  [7, "06-26T15:30", "D", "ITA", "P2", "FOR"],
  [8, "06-27T00:00", "D", "CAN", "CHN", "RIO"],
  [9, "06-27T15:30", "E", "GER", "P3", "REC"],
  [10, "06-28T00:00", "E", "KOR", "NOR", "BSB"],
  [11, "06-27T18:30", "F", "FRA", "ISL", "SSA"],
  [12, "06-27T21:00", "F", "CMR", "JAM", "SAO"],
  [13, "06-28T18:00", "G", "NED", "ALG", "FOR"],
  [14, "06-28T21:00", "G", "JPN", "MEX", "BHZ"],
  [15, "06-29T00:00", "H", "USA", "PHI", "POA"],
  [16, "06-29T19:00", "H", "IRL", "SWE", "SSA"],
  [17, "06-29T16:00", "A", "P1", "NZL", "REC"],
  [18, "06-29T23:00", "A", "BRA", "PRK", "SAO"],
  [19, "06-30T21:00", "B", "ENG", "COL", "BHZ"],
  [20, "06-30T18:00", "B", "DEN", "MAR", "POA"],
  [21, "07-01T00:00", "C", "ARG", "AUS", "RIO"],
  [22, "07-01T17:00", "C", "ESP", "MWI", "BSB"],
  [23, "07-01T23:00", "D", "P2", "CHN", "REC"],
  [24, "07-01T20:00", "D", "CAN", "ITA", "SAO"],
  [25, "07-02T19:00", "E", "GER", "KOR", "FOR"],
  [26, "07-02T22:00", "E", "NOR", "P3", "SSA"],
  [27, "07-02T16:00", "F", "JAM", "ISL", "BHZ"],
  [28, "07-03T19:00", "F", "FRA", "CMR", "POA"],
  [29, "07-03T16:00", "G", "ALG", "MEX", "REC"],
  [30, "07-03T23:00", "G", "JPN", "NED", "RIO"],
  [31, "07-04T16:00", "H", "SWE", "PHI", "FOR"],
  [32, "07-04T19:00", "H", "USA", "IRL", "SAO"],
  [33, "07-04T22:00", "A", "NZL", "PRK", "SSA"],
  [34, "07-04T22:00", "A", "P1", "BRA", "BSB"],
  [35, "07-05T19:00", "B", "MAR", "COL", "REC"],
  [36, "07-05T19:00", "B", "DEN", "ENG", "RIO"],
  [37, "07-05T22:00", "C", "ARG", "ESP", "BHZ"],
  [38, "07-05T22:00", "C", "AUS", "MWI", "POA"],
  [39, "07-06T23:00", "D", "P2", "CAN", "FOR"],
  [40, "07-06T23:00", "D", "CHN", "ITA", "BSB"],
  [41, "07-07T17:00", "E", "P3", "KOR", "REC"],
  [42, "07-07T17:00", "E", "NOR", "GER", "BHZ"],
  [43, "07-07T20:00", "F", "ISL", "CMR", "SSA"],
  [44, "07-07T20:00", "F", "JAM", "FRA", "RIO"],
  [45, "07-08T19:00", "G", "MEX", "NED", "FOR"],
  [46, "07-08T19:00", "G", "ALG", "JPN", "SAO"],
  [47, "07-09T00:00", "H", "SWE", "USA", "BSB"],
  [48, "07-09T00:00", "H", "PHI", "IRL", "POA"],
  [49, "07-10T23:00", "R16", "1A", "2B", "FOR"],
  [50, "07-10T19:00", "R16", "1C", "2D", "REC"],
  [51, "07-11T16:00", "R16", "1B", "2A", "BHZ"],
  [52, "07-11T20:00", "R16", "1D", "2C", "SAO"],
  [53, "07-12T19:00", "R16", "1E", "2F", "POA"],
  [54, "07-12T23:00", "R16", "1G", "2H", "SSA"],
  [55, "07-13T17:00", "R16", "1F", "2E", "FOR"],
  [56, "07-13T21:00", "R16", "1H", "2G", "BSB"],
  [57, "07-16T23:00", "QF", "W49", "W50", "BHZ"],
  [58, "07-16T19:00", "QF", "W53", "W54", "RIO"],
  [59, "07-17T20:00", "QF", "W51", "W52", "FOR"],
  [60, "07-17T16:00", "QF", "W55", "W56", "SAO"],
  [61, "07-20T19:00", "SF", "W57", "W58", "SAO"],
  [62, "07-21T19:00", "SF", "W59", "W60", "RIO"],
  [63, "07-24T19:00", "3RD", "L61", "L62", "SAO"],
  [64, "07-25T19:00", "FINAL", "W61", "W62", "RIO"]
];
var CUP_GAMES = GAMES.map(([n, at, stage, home, away, city]) => ({ n, kickoffUtc: `2027-${at}:00.000Z`, stage, home, away, city }));
var CUP_SEASON = 2027;
var CUP_STARTS = CUP_GAMES[0].kickoffUtc;
function cupGameOf(a, b) {
  const code = (id) => SIDES.find(([, , number2]) => number2 === id)?.[0];
  const [x, y] = [code(a), code(b)];
  return x && y ? CUP_GAMES.find((g) => g.stage.length === 1 && (g.home === x && g.away === y || g.home === y && g.away === x)) : void 0;
}

// src/lib/ask.ts
init_define_import_meta_env();

// src/lib/storage.ts
init_define_import_meta_env();
var import_preferences = __toESM(require_plugin_cjs4(), 1);
function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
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
  const cup = String(f.league.id) === "8" && f.league.season === CUP_SEASON && !f.fixture.venue?.name && status === "scheduled" ? cupGameOf(f.teams.home.id, f.teams.away.id) : void 0;
  const kickoffUtc = cup?.kickoffUtc ?? new Date(f.fixture.date).toISOString();
  return {
    id: String(f.fixture.id),
    leagueId,
    leagueName: getLeague(leagueId).name,
    kickoffUtc,
    venue: f.fixture.venue?.name ?? (cup ? `${CUP_CITIES[cup.city].stadium}, ${CUP_CITIES[cup.city].city}` : ""),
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
var SEASONS_KEY = "sfp.seasons.v1";
var SEASONS_TTL_MS = 24 * 60 * 60 * 1e3;
function seasonLabel(league, season) {
  const year = Number(season);
  const across = readJson(SEASONS_KEY, null)?.twoYears.includes(league.providerId ?? "");
  return across ? `${year}-${String((year + 1) % 100).padStart(2, "0")}` : String(year);
}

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
var OURS = { nsl: "can.nsl", canpl: "can.cpl" };
var feedCodeOf = (id) => SLUGS[id];
function listingSlugs(fixture) {
  if (!namesChannels(fixture.leagueId)) return [];
  const known = SLUGS[fixture.leagueId] ?? (currentBook().perGame ? void 0 : OURS[fixture.leagueId]);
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
  usa: "united",
  lyonnais: "lyon",
  rennais: "rennes",
  brestois: "brest"
};
function nameWords(name) {
  return name.normalize("NFD").replace(new RegExp("\\p{Mn}", "gu"), "").toLowerCase().replace(/ı/g, "i").replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w && !NOISE.has(w) && w !== "women" && w !== "femenil" && !/^\d+$/.test(w)).map((w) => ALIAS[w] ?? w);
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
  const teamName2 = (id) => getTeam(id)?.name ?? id;
  const pairs = [];
  for (const fixture of fixtures) {
    const kick = new Date(fixture.kickoffUtc).getTime();
    events.forEach((ev, index) => {
      if (Math.abs(new Date(ev.date).getTime() - kick) > CLOSE_MS) return;
      const best = (ours, theirs, short) => Math.max(nameScore(ours, theirs), short ? nameScore(ours, short) : 0);
      const home = best(teamName2(fixture.homeTeamId), ev.home, ev.homeShort);
      const away = best(teamName2(fixture.awayTeamId), ev.away, ev.awayShort);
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
    const near = (t2) => Math.abs(new Date(t2).getTime() - kick) <= CLOSE_MS;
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
var shelf = (key) => currentBook().country === "us" ? key : `${currentBook().country}:${key}`;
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
function resolve(groups, cache, on = shelf) {
  const out = {};
  for (const [key, g] of groups) {
    const entry = cache[on(key)];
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
    read: (events) => resolve(groups, Object.fromEntries(Object.entries(events).map(([key, list]) => [key, { at: "", events: list }])), (key) => key)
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

// src/words/es.ts
init_define_import_meta_env();

// src/words/es-names.ts
init_define_import_meta_env();
var countries = {
  Afghanistan: "Afganist\xE1n",
  Albania: "Albania",
  Algeria: "Argelia",
  "American Samoa": "Samoa Americana",
  Andorra: "Andorra",
  Angola: "Angola",
  Anguilla: "Anguila",
  "Antigua and Barbuda": "Antigua y Barbuda",
  Argentina: "Argentina",
  Armenia: "Armenia",
  Aruba: "Aruba",
  Australia: "Australia",
  Austria: "Austria",
  Azerbaijan: "Azerbaiy\xE1n",
  Bahamas: "Bahamas",
  Bahrain: "Bar\xE9in",
  Bangladesh: "Banglad\xE9s",
  Barbados: "Barbados",
  Belarus: "Bielorrusia",
  Belgium: "B\xE9lgica",
  Belize: "Belice",
  Benin: "Ben\xEDn",
  Bermuda: "Bermudas",
  Bhutan: "But\xE1n",
  Bolivia: "Bolivia",
  Bosnia: "Bosnia",
  "Bosnia & Herzegovina": "Bosnia y Herzegovina",
  "Bosnia and Herzegovina": "Bosnia y Herzegovina",
  "Bosnia-Herzegovina": "Bosnia y Herzegovina",
  "Bosnia Herzegovina": "Bosnia y Herzegovina",
  Botswana: "Botsuana",
  Brazil: "Brasil",
  "British Virgin Islands": "Islas V\xEDrgenes Brit\xE1nicas",
  Brunei: "Brun\xE9i",
  "Brunei Darussalam": "Brun\xE9i",
  Bulgaria: "Bulgaria",
  "Burkina Faso": "Burkina Faso",
  Burundi: "Burundi",
  Cambodia: "Camboya",
  Cameroon: "Camer\xFAn",
  Canada: "Canad\xE1",
  "Cape Verde": "Cabo Verde",
  "Cape Verde Islands": "Cabo Verde",
  "Cayman Islands": "Islas Caim\xE1n",
  "Central African Republic": "Rep\xFAblica Centroafricana",
  Chad: "Chad",
  Chile: "Chile",
  China: "China",
  "China PR": "China",
  "Chinese Taipei": "China Taip\xE9i",
  Colombia: "Colombia",
  Comoros: "Comoras",
  Congo: "Congo",
  "Congo DR": "RD del Congo",
  "DR Congo": "RD del Congo",
  "Cook Islands": "Islas Cook",
  "Costa Rica": "Costa Rica",
  "C\xF4te d'Ivoire": "Costa de Marfil",
  Crimea: "Crimea",
  Croatia: "Croacia",
  Cuba: "Cuba",
  Curacao: "Curazao",
  Cura\u00E7ao: "Curazao",
  Cyprus: "Chipre",
  Czechia: "Chequia",
  "Czech Republic": "Chequia",
  Denmark: "Dinamarca",
  Djibouti: "Yibuti",
  Dominica: "Dominica",
  "Dominican Republic": "Rep\xFAblica Dominicana",
  Ecuador: "Ecuador",
  Egypt: "Egipto",
  "El Salvador": "El Salvador",
  England: "Inglaterra",
  "Equatorial Guinea": "Guinea Ecuatorial",
  Eritrea: "Eritrea",
  Estonia: "Estonia",
  Eswatini: "Esuatini",
  Ethiopia: "Etiop\xEDa",
  "Faroe Islands": "Islas Feroe",
  Fiji: "Fiyi",
  Finland: "Finlandia",
  France: "Francia",
  "French Guiana": "Guayana Francesa",
  "FYR Macedonia": "Macedonia del Norte",
  Gabon: "Gab\xF3n",
  Gambia: "Gambia",
  Georgia: "Georgia",
  Germany: "Alemania",
  Ghana: "Ghana",
  Gibraltar: "Gibraltar",
  Greece: "Grecia",
  Grenada: "Granada",
  Guadeloupe: "Guadalupe",
  Guam: "Guam",
  Guatemala: "Guatemala",
  Guinea: "Guinea",
  "Guinea-Bissau": "Guinea-Bis\xE1u",
  Guyana: "Guyana",
  Haiti: "Hait\xED",
  Honduras: "Honduras",
  "Hong Kong": "Hong Kong",
  Hungary: "Hungr\xEDa",
  Iceland: "Islandia",
  India: "India",
  Indonesia: "Indonesia",
  Iran: "Ir\xE1n",
  Iraq: "Irak",
  Ireland: "Irlanda",
  "Rep. Of Ireland": "Irlanda",
  "Republic of Ireland": "Irlanda",
  Israel: "Israel",
  Italy: "Italia",
  "Ivory Coast": "Costa de Marfil",
  Jamaica: "Jamaica",
  Japan: "Jap\xF3n",
  Jordan: "Jordania",
  Kazakhstan: "Kazajist\xE1n",
  Kenya: "Kenia",
  "Korea DPR": "Corea del Norte",
  "North Korea": "Corea del Norte",
  "South Korea": "Corea del Sur",
  "Korea Republic": "Corea del Sur",
  Kosovo: "Kosovo",
  Kuwait: "Kuwait",
  Kyrgyzstan: "Kirguist\xE1n",
  Laos: "Laos",
  Latvia: "Letonia",
  Lebanon: "L\xEDbano",
  Lesotho: "Lesoto",
  Liberia: "Liberia",
  Libya: "Libia",
  Liechtenstein: "Liechtenstein",
  Lithuania: "Lituania",
  Luxembourg: "Luxemburgo",
  Macao: "Macao",
  Macau: "Macao",
  Macedonia: "Macedonia del Norte",
  "North Macedonia": "Macedonia del Norte",
  Madagascar: "Madagascar",
  Malawi: "Malaui",
  Malaysia: "Malasia",
  Maldives: "Maldivas",
  Mali: "Mal\xED",
  Malta: "Malta",
  Martinique: "Martinica",
  Mauritania: "Mauritania",
  Mauritius: "Mauricio",
  Mexico: "M\xE9xico",
  Moldova: "Moldavia",
  Monaco: "M\xF3naco",
  Mongolia: "Mongolia",
  Montenegro: "Montenegro",
  Montserrat: "Montserrat",
  Morocco: "Marruecos",
  Mozambique: "Mozambique",
  Myanmar: "Birmania",
  Namibia: "Namibia",
  Nepal: "Nepal",
  Netherlands: "Pa\xEDses Bajos",
  "New Caledonia": "Nueva Caledonia",
  "New Zealand": "Nueva Zelanda",
  Nicaragua: "Nicaragua",
  Niger: "N\xEDger",
  Nigeria: "Nigeria",
  "Northern Ireland": "Irlanda del Norte",
  Norway: "Noruega",
  Oman: "Om\xE1n",
  Pakistan: "Pakist\xE1n",
  Palestine: "Palestina",
  Panama: "Panam\xE1",
  "Papua New Guinea": "Pap\xFAa Nueva Guinea",
  Paraguay: "Paraguay",
  Peru: "Per\xFA",
  Philippines: "Filipinas",
  Poland: "Polonia",
  Portugal: "Portugal",
  "Puerto Rico": "Puerto Rico",
  Qatar: "Catar",
  Reunion: "Reuni\xF3n",
  Romania: "Rumania",
  Russia: "Rusia",
  Rwanda: "Ruanda",
  "Saint Kitts and Nevis": "San Crist\xF3bal y Nieves",
  "St. Kitts and Nevis": "San Crist\xF3bal y Nieves",
  "Saint Lucia": "Santa Luc\xEDa",
  "St. Lucia": "Santa Luc\xEDa",
  "Saint Vincent and the Grenadines": "San Vicente y las Granadinas",
  "St. Vincent / Grenadines": "San Vicente y las Granadinas",
  Samoa: "Samoa",
  "San Marino": "San Marino",
  "Sao Tome and Principe": "Santo Tom\xE9 y Pr\xEDncipe",
  "Saudi Arabia": "Arabia Saudita",
  Scotland: "Escocia",
  Senegal: "Senegal",
  Serbia: "Serbia",
  Seychelles: "Seychelles",
  "Sierra Leone": "Sierra Leona",
  Singapore: "Singapur",
  "Sint Maarten": "Sint Maarten",
  Slovakia: "Eslovaquia",
  Slovenia: "Eslovenia",
  "Solomon Islands": "Islas Salom\xF3n",
  Somalia: "Somalia",
  "South Africa": "Sud\xE1frica",
  "South Sudan": "Sud\xE1n del Sur",
  Spain: "Espa\xF1a",
  "Sri Lanka": "Sri Lanka",
  Sudan: "Sud\xE1n",
  Suriname: "Surinam",
  Sweden: "Suecia",
  Switzerland: "Suiza",
  Syria: "Siria",
  Tahiti: "Tahit\xED",
  Tajikistan: "Tayikist\xE1n",
  Tanzania: "Tanzania",
  Thailand: "Tailandia",
  "Timor-Leste": "Timor Oriental",
  Togo: "Togo",
  Tonga: "Tonga",
  "Trinidad and Tobago": "Trinidad y Tobago",
  Tunisia: "T\xFAnez",
  Turkey: "Turqu\xEDa",
  T\u00FCrkiye: "Turqu\xEDa",
  Turkmenistan: "Turkmenist\xE1n",
  "Turks and Caicos Islands": "Islas Turcas y Caicos",
  Uganda: "Uganda",
  Ukraine: "Ucrania",
  "United Arab Emirates": "Emiratos \xC1rabes Unidos",
  Uruguay: "Uruguay",
  "US Virgin Islands": "Islas V\xEDrgenes de EE. UU.",
  USA: "Estados Unidos",
  "United States": "Estados Unidos",
  Uzbekistan: "Uzbekist\xE1n",
  Vanuatu: "Vanuatu",
  Venezuela: "Venezuela",
  Vietnam: "Vietnam",
  Wales: "Gales",
  World: "Mundo",
  Yemen: "Yemen",
  Zambia: "Zambia",
  Zanzibar: "Zanz\xEDbar",
  Zimbabwe: "Zimbabue"
};
var teams = {
  // Europe
  "Atl\xE9tico Madrid": "Atl\xE9tico de Madrid",
  "Atletico Madrid": "Atl\xE9tico de Madrid",
  "Celta Vigo": "Celta de Vigo",
  "Deportivo La Coruna": "Deportivo La Coru\xF1a",
  "Racing Santander": "Racing de Santander",
  "Sporting Gijon": "Sporting de Gij\xF3n",
  Alaves: "Alav\xE9s",
  Almeria: "Almer\xEDa",
  Cadiz: "C\xE1diz",
  Castellon: "Castell\xF3n",
  Cordoba: "C\xF3rdoba",
  "Granada CF": "Granada",
  Leganes: "Legan\xE9s",
  Malaga: "M\xE1laga",
  Mirandes: "Mirand\xE9s",
  "Edf Logrono": "EDF Logro\xF1o",
  "Granad. Tenerife": "Granadilla Tenerife",
  "Bayern Munich": "Bayern M\xFAnich",
  "Eintracht Frankfurt": "Eintracht Fr\xE1ncfort",
  "Union Berlin": "Uni\xF3n Berl\xEDn",
  "1. FC K\xF6ln": "Colonia",
  "Inter Milan": "Inter de Mil\xE1n",
  "AC Milan": "Milan",
  "AS Roma": "Roma",
  Genoa: "G\xE9nova",
  Marseille: "Marsella",
  Nice: "Niza",
  Monaco: "M\xF3naco",
  "FC Porto": "Porto",
  "Sporting CP": "Sporting de Lisboa",
  Famalicao: "Famalic\xE3o",
  "GIL Vicente": "Gil Vicente",
  Maritimo: "Mar\xEDtimo",
  "Academico Viseu": "Acad\xE9mico de Viseu",
  "Club Brugge": "Brujas",
  "Club Brugge KV": "Brujas",
  Gent: "Gante",
  Antwerp: "Amberes",
  "FC Copenhagen": "Copenhague",
  "Slavia Praha": "Slavia Praga",
  "Slavia Prague": "Slavia Praga",
  "Sparta Praha": "Sparta Praga",
  "Sparta Prague": "Sparta Praga",
  "Dynamo Kyiv": "Dinamo de Kiev",
  "Red Star Belgrade": "Estrella Roja",
  "FK Crvena Zvezda": "Estrella Roja",
  "BSC Young Boys": "Young Boys",
  "FC Basel 1893": "Basilea",
  "Red Bull Salzburg": "Red Bull Salzburgo",
  "Rapid Vienna": "Rapid de Viena",
  "Austria Vienna": "Austria de Viena",
  // Mexico
  "Club Am\xE9rica": "Am\xE9rica",
  "Club America": "Am\xE9rica",
  "Chivas Guadalajara": "Chivas",
  "Guadalajara Chivas": "Chivas",
  "Pumas UNAM": "Pumas",
  "U.N.A.M. - Pumas": "Pumas",
  "Tigres UANL": "Tigres",
  "CF Pachuca": "Pachuca",
  Leon: "Le\xF3n",
  "Club Queretaro": "Quer\xE9taro",
  "Club Tijuana": "Tijuana",
  "FC Ju\xE1rez": "Ju\xE1rez",
  "FC Juarez": "Ju\xE1rez",
  "Atletico San Luis": "Atl\xE9tico San Luis",
  "Atlante FC": "Atlante",
  "CDS Tampico Madero": "Tampico Madero",
  "Correcaminos Uat": "Correcaminos",
  "Venados FC": "Venados",
  // South America
  "Argentinos JRS": "Argentinos Juniors",
  "Atletico Tucuman": "Atl\xE9tico Tucum\xE1n",
  "Belgrano Cordoba": "Belgrano",
  "Central Cordoba de Santiago": "Central C\xF3rdoba",
  "Defensa Y Justicia": "Defensa y Justicia",
  "Estudiantes L.P.": "Estudiantes de La Plata",
  "Estudiantes de Rio Cuarto": "Estudiantes de R\xEDo Cuarto",
  "Gimnasia L.P.": "Gimnasia de La Plata",
  "Gimnasia M.": "Gimnasia de Mendoza",
  Huracan: "Hurac\xE1n",
  "Independ. Rivadavia": "Independiente Rivadavia",
  "Instituto Cordoba": "Instituto",
  Lanus: "Lan\xFAs",
  "Newells Old Boys": "Newell's Old Boys",
  "Sarmiento Junin": "Sarmiento",
  "Talleres Cordoba": "Talleres",
  "Union Santa Fe": "Uni\xF3n de Santa Fe",
  "Velez Sarsfield": "V\xE9lez Sarsfield",
  "Atletico DE Rafaela": "Atl\xE9tico de Rafaela",
  "Colon Santa Fe": "Col\xF3n",
  "Defensores De Belgrano": "Defensores de Belgrano",
  "Deportivo Maipu": "Deportivo Maip\xFA",
  "Deportivo Moron": "Deportivo Mor\xF3n",
  "Gimnasia Jujuy": "Gimnasia de Jujuy",
  "Gimnasia Y Tiro": "Gimnasia y Tiro",
  "Racing Cordoba": "Racing de C\xF3rdoba",
  "San Martin S.J.": "San Mart\xEDn de San Juan",
  "San Martin Tucuman": "San Mart\xEDn de Tucum\xE1n",
  "Tristan Suarez": "Trist\xE1n Su\xE1rez",
  "America de Cali": "Am\xE9rica de Cali",
  "Atletico Nacional": "Atl\xE9tico Nacional",
  Cucuta: "C\xFAcuta",
  "Independiente Medellin": "Independiente Medell\xEDn",
  "Internacional de Bogota": "Internacional de Bogot\xE1",
  "A. Italiano": "Audax Italiano",
  "D. La Serena": "Deportes La Serena",
  "Everton de Vina": "Everton de Vi\xF1a",
  Nublense: "\xD1ublense",
  "U. Catolica": "Universidad Cat\xF3lica",
  "Union La Calera": "Uni\xF3n La Calera",
  "Universidad de Concepcion": "Universidad de Concepci\xF3n",
  "Alianza Atletico": "Alianza Atl\xE9tico",
  "Atletico Grau": "Atl\xE9tico Grau",
  "FBC Melgar": "Melgar",
  "Delfin SC": "Delf\xEDn",
  "LDU de Quito": "Liga de Quito",
  Macara: "Macar\xE1",
  "Tecnico Universitario": "T\xE9cnico Universitario",
  "Universidad Catolica": "Universidad Cat\xF3lica",
  "Atletico Torque": "Atl\xE9tico Torque",
  "Central Espanol": "Central Espa\xF1ol",
  "Club Nacional": "Nacional",
  Penarol: "Pe\xF1arol",
  "Cerro Porteno": "Cerro Porte\xF1o",
  "Club Guarani": "Guaran\xED",
  "Libertad Asuncion": "Libertad",
  "Nacional Asuncion": "Nacional",
  "Rubio NU": "Rubio \xD1u",
  "Sportivo Luqueno": "Sportivo Luque\xF1o",
  "Mineros Potosi": "Mineros Potos\xED",
  "Deportivo Tachira FC": "Deportivo T\xE1chira",
  "Estudiantes de Merida FC": "Estudiantes de M\xE9rida",
  "America Mineiro": "Am\xE9rica Mineiro",
  "Atletico-MG": "Atl\xE9tico Mineiro",
  "Atletico Goianiense": "Atl\xE9tico Goianiense",
  "Atletico Paranaense": "Athletico Paranaense",
  Avai: "Ava\xED",
  Ceara: "Cear\xE1",
  "Chapecoense-sc": "Chapecoense",
  Criciuma: "Crici\xFAma",
  Cuiaba: "Cuiab\xE1",
  Goias: "Goi\xE1s",
  Gremio: "Gr\xEAmio",
  "Nautico Recife": "N\xE1utico",
  "Sao Paulo": "S\xE3o Paulo",
  "Vasco DA Gama": "Vasco da Gama",
  Vitoria: "Vit\xF3ria",
  // Central America
  "CS Cartagines": "Cartagin\xE9s",
  "CS Herediano": "Herediano",
  "Deportivo Saprissa": "Saprissa",
  "LD Alajuelense": "Alajuelense",
  "Perez Zeledon": "P\xE9rez Zeled\xF3n",
  "Sporting San Jose": "Sporting San Jos\xE9",
  "Atletico Independiente": "Atl\xE9tico Independiente",
  "CD Marathon": "Marath\xF3n",
  "CD Motagua": "Motagua",
  "CD Olimpia": "Olimpia",
  "Lobos Upnfm": "Lobos UPNFM",
  "Real Espana": "Real Espa\xF1a",
  "Atletico Balboa": "Atl\xE9tico Balboa",
  "CD Arabe Unido": "\xC1rabe Unido",
  "Union Cocle": "Uni\xF3n Cocl\xE9"
};
var leagues = {
  other: "F\xFAtbol",
  "1": "Copa Mundial de la FIFA|Mundial",
  "4": "Eurocopa",
  "5": "Liga de Naciones de la UEFA|Liga de Naciones UEFA",
  "6": "Copa Africana de Naciones|Copa Africana",
  "7": "Copa Asi\xE1tica",
  "8": "Mundial Femenil de la FIFA|Mundial Femenil",
  "10": "Amistosos",
  "12": "Champions League Africana|Champions Africana",
  "15": "Mundial de Clubes",
  "16": "Copa de Campeones de CONCACAF|Concachampions",
  "19": "Campeonato Africano de Naciones|Africano de Naciones",
  "20": "Copa Confederaci\xF3n de la CAF|Copa Confederaci\xF3n",
  "21": "Copa Confederaciones",
  "22": "Copa Oro de CONCACAF|Copa Oro",
  "25": "Copa del Golfo",
  "29": "Eliminatorias Mundialistas \xB7 \xC1frica|Eliminatorias \xC1frica",
  "30": "Eliminatorias Mundialistas \xB7 Asia|Eliminatorias Asia",
  "31": "Eliminatorias Mundialistas \xB7 CONCACAF|Eliminatorias CONCACAF",
  "32": "Eliminatorias Mundialistas \xB7 UEFA|Eliminatorias UEFA",
  "33": "Eliminatorias Mundialistas \xB7 Ocean\xEDa|Eliminatorias Ocean\xEDa",
  "34": "Eliminatorias Mundialistas \xB7 CONMEBOL|Eliminatorias CONMEBOL",
  "35": "Clasificaci\xF3n a la Copa Asi\xE1tica|Clasif. Copa Asi\xE1tica",
  "36": "Clasificaci\xF3n a la Copa Africana de Naciones|Clasif. Copa Africana",
  "37": "Repechaje intercontinental al Mundial|Repechaje mundialista",
  "38": "Eurocopa Sub-21",
  "44": "Women's Super League \xB7 Inglaterra|Women's Super League",
  "48": "Carabao Cup",
  "81": "Copa de Alemania (DFB-Pokal)|Copa de Alemania",
  "94": "Liga de Portugal",
  "128": "Liga Profesional Argentina|Liga Argentina",
  "137": "Copa Italia",
  "142": "Liga F \xB7 Espa\xF1a|Liga F",
  "179": "Premiership de Escocia",
  "203": "S\xFCper Lig de Turqu\xEDa|S\xFCper Lig",
  "307": "Saudi Pro League|Liga Saud\xED",
  "480": "Juegos Ol\xEDmpicos, varonil|Ol\xEDmpicos varonil",
  "490": "Mundial Sub-20",
  "493": "Eurocopa Sub-19",
  "524": "Juegos Ol\xEDmpicos, femenil|Ol\xEDmpicos femenil",
  "525": "UEFA Champions League Femenil|Champions Femenil",
  "531": "Supercopa de la UEFA|Supercopa UEFA",
  "533": "Supercopa de \xC1frica",
  "536": "Liga de Naciones de CONCACAF|Liga de Naciones CONCACAF",
  "537": "Premundial Sub-20 de CONCACAF|CONCACAF Sub-20",
  "540": "Copa Libertadores Sub-20",
  "541": "Recopa Sudamericana",
  "547": "Supercopa de Italia",
  "587": "Mundial Sub-17",
  "666": "Amistosos femeniles",
  "667": "Amistosos de clubes",
  "743": "Eurocopa Femenil",
  "767": "Liga CONCACAF",
  "773": "Sudamericano Sub-20",
  "804": "Copa del Caribe",
  "805": "Copa Centroamericana",
  "808": "Clasificaci\xF3n a la Liga de Naciones de CONCACAF|Clasif. Liga de Naciones",
  "858": "Clasificaci\xF3n a la Copa Oro|Clasif. Copa Oro",
  "860": "Copa \xC1rabe",
  "880": "Clasificaci\xF3n al Mundial Femenil \xB7 UEFA|Clasif. Mundial Femenil",
  "897": "Copa Asi\xE1tica Femenil",
  "913": "Finalissima",
  "920": "Mundial Femenil Sub-20",
  "921": "Eurocopa Sub-17",
  "922": "Copa Africana de Naciones Femenil|Copa Africana Femenil",
  "926": "Copa Am\xE9rica Femenina",
  "927": "Clasificaci\xF3n al Mundial Femenil \xB7 CONCACAF|Clasif. Mundial Femenil",
  "949": "Copa Libertadores Femenina",
  "950": "Mundial Femenil Sub-17",
  "960": "Clasificaci\xF3n a la Eurocopa|Clasif. Eurocopa",
  "963": "Premundial Sub-17 de CONCACAF|CONCACAF Sub-17",
  "1028": "Copa Centroamericana de CONCACAF|Copa Centroamericana",
  "1040": "Liga de Naciones Femenil de la UEFA|Liga de Naciones Femenil",
  "1045": "Juegos Panamericanos",
  "1046": "Clasificaci\xF3n a la Copa Oro W|Clasif. Copa Oro W",
  "1057": "Copa Oro W",
  "1083": "Clasificaci\xF3n a la Eurocopa Femenil|Clasif. Eurocopa Femenil",
  "1136": "Copa de Campeones W de CONCACAF|Copa de Campeones W",
  "1168": "Copa Intercontinental de la FIFA|Copa Intercontinental",
  "1182": "Northern Super League \xB7 Canad\xE1|Northern Super League",
  "1186": "Repechaje al Mundial de Clubes|Repechaje Mundial Clubes",
  "1191": "Europa Cup Femenil de la UEFA|Europa Cup Femenil",
  "1206": "Liga de Naciones Femenina de CONMEBOL|Liga de Naciones Femenina",
  "1217": "Copa de Campeonas de la FIFA|Copa de Campeonas",
  "1237": "Juegos Centroamericanos y del Caribe|Centroamericanos"
};
var zones = {
  EST: "hora del Este",
  EDT: "hora del Este",
  CST: "hora del Centro",
  CDT: "hora del Centro",
  MST: "hora de la Monta\xF1a",
  MDT: "hora de la Monta\xF1a",
  PST: "hora del Pac\xEDfico",
  PDT: "hora del Pac\xEDfico",
  AKST: "hora de Alaska",
  AKDT: "hora de Alaska",
  HST: "hora de Haw\xE1i",
  AST: "hora del Atl\xE1ntico",
  ADT: "hora del Atl\xE1ntico",
  NST: "hora de Terranova",
  NDT: "hora de Terranova",
  "time America/Mexico_City": "hora del centro de M\xE9xico",
  "United States": "Estados Unidos",
  Canada: "Canad\xE1",
  Mexico: "M\xE9xico",
  "Caribbean and Central America": "Caribe y Centroam\xE9rica",
  "South America": "Sudam\xE9rica",
  Europe: "Europa",
  "Africa and the Middle East": "\xC1frica y Medio Oriente",
  "Asia and Oceania": "Asia y Ocean\xEDa",
  "More places": "M\xE1s lugares",
  Africa: "\xC1frica",
  America: "Am\xE9rica",
  Arctic: "\xC1rtico",
  Atlantic: "Atl\xE1ntico",
  Indian: "\xCDndico",
  Pacific: "Pac\xEDfico",
  "America/New_York": "Este \xB7 Nueva York, Miami",
  "America/Chicago": "Centro \xB7 Chicago, Houston",
  "America/Denver": "Monta\xF1a \xB7 Denver",
  "America/Los_Angeles": "Pac\xEDfico \xB7 Los \xC1ngeles, Seattle",
  "Pacific/Honolulu": "Haw\xE1i \xB7 Honolulu",
  "America/Toronto": "Este \xB7 Toronto, Montreal",
  "America/Winnipeg": "Centro \xB7 Winnipeg",
  "America/Edmonton": "Monta\xF1a \xB7 Calgary, Edmonton",
  "America/Vancouver": "Pac\xEDfico \xB7 Vancouver",
  "America/Halifax": "Atl\xE1ntico \xB7 Halifax",
  "America/St_Johns": "Terranova \xB7 San Juan de Terranova",
  "America/Mexico_City": "Ciudad de M\xE9xico, Guadalajara, Monterrey",
  "America/Havana": "La Habana",
  "America/Port_of_Spain": "Puerto Espa\xF1a",
  "America/Guatemala": "Ciudad de Guatemala",
  "America/Panama": "Ciudad de Panam\xE1",
  "Europe/London": "Londres, Dubl\xEDn",
  "Europe/Lisbon": "Lisboa",
  "Atlantic/Canary": "Islas Canarias",
  "Europe/Paris": "Par\xEDs",
  "Europe/Brussels": "Bruselas, \xC1msterdam",
  "Europe/Berlin": "Berl\xEDn, M\xFAnich",
  "Europe/Rome": "Roma, Mil\xE1n",
  "Europe/Stockholm": "Estocolmo, Copenhague, Oslo",
  "Europe/Warsaw": "Varsovia",
  "Europe/Athens": "Atenas",
  "Europe/Kiev": "Kiev",
  "Europe/Istanbul": "Estambul",
  "Europe/Moscow": "Mosc\xFA",
  "Africa/Abidjan": "Abiy\xE1n, Acra, Dakar",
  "Africa/Lagos": "Lagos, Argel, T\xFAnez",
  "Africa/Cairo": "El Cairo",
  "Africa/Johannesburg": "Johannesburgo",
  "Asia/Riyadh": "Riad, Doha",
  "Asia/Dubai": "Dub\xE1i",
  "Asia/Karachi": "Karachi",
  "Asia/Calcutta": "Bombay, Delhi",
  "Asia/Dhaka": "Daca",
  "Asia/Jakarta": "Yakarta",
  "Asia/Singapore": "Singapur, Kuala Lumpur",
  "Asia/Shanghai": "Shangh\xE1i, Pek\xEDn",
  "Asia/Seoul": "Se\xFAl",
  "Asia/Tokyo": "Tokio",
  "Australia/Sydney": "S\xEDdney, Melbourne",
  // The longer list at the end: one city each
  "city Accra": "Acra",
  "city Addis Ababa": "Ad\xEDs Abeba",
  "city Adelaide": "Adelaida",
  "city Aden": "Ad\xE9n",
  "city Algiers": "Argel",
  "city Almaty": "Almat\xFD",
  "city Amman": "Am\xE1n",
  "city Amsterdam": "\xC1msterdam",
  "city Baghdad": "Bagdad",
  "city Bahrain": "Bar\xE9in",
  "city Baku": "Bak\xFA",
  "city Belem": "Bel\xE9m",
  "city Belgrade": "Belgrado",
  "city Belize": "Belice",
  "city Bermuda": "Bermudas",
  "city Brunei": "Brun\xE9i",
  "city Bucharest": "Bucarest",
  "city Cape Verde": "Cabo Verde",
  "city Cayenne": "Cayena",
  "city Cayman": "Islas Caim\xE1n",
  "city Chisinau": "Chisin\xE1u",
  "city Copenhagen": "Copenhague",
  "city Cordoba": "C\xF3rdoba",
  "city Cuiaba": "Cuiab\xE1",
  "city Curacao": "Curazao",
  "city Damascus": "Damasco",
  "city Djibouti": "Yibuti",
  "city Dublin": "Dubl\xEDn",
  "city Easter": "Isla de Pascua",
  "city El Aaiun": "El Aai\xFAn",
  "city Faeroe": "Islas Feroe",
  "city Galapagos": "Gal\xE1pagos",
  "city Grenada": "Granada",
  "city Guadeloupe": "Guadalupe",
  "city Hebron": "Hebr\xF3n",
  "city Indianapolis": "Indian\xE1polis",
  "city Isle of Man": "Isla de Man",
  "city Jerusalem": "Jerusal\xE9n",
  "city Katmandu": "Katmand\xFA",
  "city Khartoum": "Jartum",
  "city Lome": "Lom\xE9",
  "city Luxembourg": "Luxemburgo",
  "city Macau": "Macao",
  "city Maceio": "Macei\xF3",
  "city Maldives": "Maldivas",
  "city Martinique": "Martinica",
  "city Mauritius": "Mauricio",
  "city Merida": "M\xE9rida",
  "city Mogadishu": "Mogadiscio",
  "city Monaco": "M\xF3naco",
  "city Muscat": "Mascate",
  "city Port-au-Prince": "Puerto Pr\xEDncipe",
  "city Prague": "Praga",
  "city Pyongyang": "Pionyang",
  "city Qatar": "Catar",
  "city Rangoon": "Rang\xFAn",
  "city Reunion": "Reuni\xF3n",
  "city Reykjavik": "Reikiavik",
  "city Saigon": "Ciudad Ho Chi Minh",
  "city Sao Tome": "Santo Tom\xE9",
  "city Skopje": "Skopie",
  "city Sofia": "Sof\xEDa",
  "city St Barthelemy": "San Bartolom\xE9",
  "city St Helena": "Santa Elena",
  "city St Kitts": "San Crist\xF3bal",
  "city St Lucia": "Santa Luc\xEDa",
  "city St Thomas": "Santo Tom\xE1s",
  "city St Vincent": "San Vicente",
  "city Tahiti": "Tahit\xED",
  "city Taipei": "Taip\xE9i",
  "city Tallinn": "Tallin",
  "city Tashkent": "Taskent",
  "city Tbilisi": "Tiflis",
  "city Tehran": "Teher\xE1n",
  "city Tirane": "Tirana",
  "city Tripoli": "Tr\xEDpoli",
  "city Tucuman": "Tucum\xE1n",
  "city Tunis": "T\xFAnez",
  "city Vatican": "Vaticano",
  "city Vienna": "Viena",
  "city Vilnius": "Vilna",
  "city Yekaterinburg": "Ekaterimburgo",
  "city Yerevan": "Erev\xE1n",
  "city Zurich": "Z\xFArich"
};
var terms = {
  goalkeeper: "portero",
  defender: "defensa",
  midfielder: "mediocampista",
  attacker: "delantero",
  // Why a card was shown
  foul: "falta",
  argument: "reclamo",
  dissent: "protesta",
  "time wasting": "p\xE9rdida de tiempo",
  "delay of game": "p\xE9rdida de tiempo",
  simulation: "simulaci\xF3n",
  diving: "simulaci\xF3n",
  handball: "mano",
  "professional handball": "mano intencional",
  "off the ball foul": "falta sin bal\xF3n",
  "serious foul": "falta grave",
  "professional foul last man": "falta de \xFAltimo hombre",
  "persistent fouling": "faltas reiteradas",
  "persistent infringement": "faltas reiteradas",
  "not retreating": "no respet\xF3 la distancia",
  "violent conduct": "conducta violenta",
  "unsportsmanlike conduct": "conducta antideportiva",
  "unsporting behaviour": "conducta antideportiva",
  "dangerous play": "juego peligroso",
  roughing: "juego brusco",
  holding: "jal\xF3n",
  tripping: "zancadilla",
  elbowing: "codazo",
  headbutt: "cabezazo",
  fighting: "pelea",
  spitting: "escupi\xF3 a un rival",
  "offensive language": "insultos",
  "leaving field": "sali\xF3 de la cancha",
  "entering field": "entr\xF3 a la cancha sin permiso",
  "excessive celebration": "festejo excesivo",
  // Video reviews
  "goal cancelled": "gol anulado",
  "goal disallowed": "gol anulado",
  "goal disallowed - offside": "gol anulado por fuera de lugar",
  "goal disallowed - handball": "gol anulado por mano",
  "goal disallowed - foul": "gol anulado por falta",
  "goal confirmed": "gol confirmado",
  "penalty confirmed": "penal confirmado",
  "penalty awarded": "penal marcado",
  "penalty cancelled": "penal anulado",
  "red card cancelled": "roja anulada",
  "card upgrade": "la tarjeta cambi\xF3 a roja",
  // Why a player is out
  injury: "lesi\xF3n",
  knock: "golpe",
  illness: "enfermedad",
  flu: "gripe",
  virus: "virus",
  "health problems": "problemas de salud",
  inactive: "inactivo",
  rest: "descanso",
  fitness: "condici\xF3n f\xEDsica",
  "lacking match fitness": "falta de ritmo",
  "red card": "tarjeta roja",
  "yellow cards": "acumulaci\xF3n de amarillas",
  suspended: "suspendido",
  suspension: "suspendido",
  "disciplinary reasons": "motivos disciplinarios",
  "coach's decision": "decisi\xF3n del t\xE9cnico",
  "personal reasons": "motivos personales",
  "international duty": "est\xE1 con su selecci\xF3n",
  "national selection": "est\xE1 con su selecci\xF3n",
  "off the roster": "fuera de la lista",
  "transfer negotiations": "negocia su traspaso",
  "loan agreement": "cl\xE1usula de pr\xE9stamo",
  concussion: "conmoci\xF3n cerebral",
  wound: "herida",
  surgery: "cirug\xEDa",
  fracture: "fractura",
  hernia: "hernia",
  appendicitis: "apendicitis",
  "muscle bruise": "contusi\xF3n muscular",
  "back bruise": "contusi\xF3n en la espalda",
  "torn muscle": "desgarro muscular",
  "muscle fatigue": "fatiga muscular",
  "jumpers knee": "tendinitis en la rodilla",
  "knee injury - acl": "lesi\xF3n de ligamento cruzado",
  "broken leg": "fractura de pierna",
  "broken foot": "fractura de pie",
  "broken ankle": "fractura de tobillo",
  "broken toe": "fractura en un dedo del pie",
  "broken arm": "fractura de brazo",
  "broken hand": "fractura de mano",
  "broken wrist": "fractura de mu\xF1eca",
  "broken nose": "fractura de nariz",
  "broken collarbone": "fractura de clav\xEDcula",
  "broken ribs": "fractura de costillas",
  "body muscle": "muscular",
  "body knee": "de rodilla",
  "body thigh": "en el muslo",
  "body ankle": "de tobillo",
  "body hamstring": "en los isquiotibiales",
  "body back": "de espalda",
  "body calf": "en la pantorrilla",
  "body foot": "en el pie",
  "body groin": "en la ingle",
  "body hip": "de cadera",
  "body heel": "en el tal\xF3n",
  "body leg": "en la pierna",
  "body lower-body": "en la parte baja del cuerpo",
  "body upper-body": "en la parte alta del cuerpo",
  "body head": "en la cabeza",
  "body shoulder": "de hombro",
  "body adductor": "en los aductores",
  "body abdominal": "abdominal",
  "body arm": "en el brazo",
  "body hand": "en la mano",
  "body wrist": "de mu\xF1eca",
  "body elbow": "de codo",
  "body finger": "en un dedo de la mano",
  "body toe": "en un dedo del pie",
  "body rib": "en las costillas",
  "body neck": "en el cuello",
  "body eye": "en un ojo",
  "body nose": "en la nariz",
  "body shin": "en la espinilla",
  "body achilles": "en el tend\xF3n de Aquiles",
  "body achilles tendon": "en el tend\xF3n de Aquiles",
  "body ligament": "de ligamentos",
  "body cruciate ligament": "de ligamento cruzado",
  "body meniscus": "de menisco",
  "body tendon": "en un tend\xF3n",
  // Competitions in a player's record and among the honors, where the source gives a name and no number
  "world cup": "Mundial",
  "fifa world cup": "Copa Mundial",
  "world cup - women": "Mundial Femenil",
  "world cup - u20": "Mundial Sub-20",
  "world cup - u17": "Mundial Sub-17",
  "fifa club world cup": "Mundial de Clubes",
  "fifa intercontinental cup": "Copa Intercontinental",
  "euro championship": "Eurocopa",
  "european championship": "Eurocopa",
  "uefa european championship": "Eurocopa",
  "euro championship - qualification": "Clasificaci\xF3n a la Eurocopa",
  "uefa u21 championship": "Eurocopa Sub-21",
  "uefa u19 championship": "Eurocopa Sub-19",
  "uefa u17 championship": "Eurocopa Sub-17",
  "uefa nations league": "Liga de Naciones de la UEFA",
  "uefa super cup": "Supercopa de la UEFA",
  "uefa champions league women": "Champions League Femenil",
  "copa america": "Copa Am\xE9rica",
  "conmebol copa america": "Copa Am\xE9rica",
  "africa cup of nations": "Copa Africana de Naciones",
  "caf africa cup of nations": "Copa Africana de Naciones",
  "arab club champions cup": "Copa \xC1rabe de Clubes",
  "asian cup": "Copa Asi\xE1tica",
  "concacaf gold cup": "Copa Oro",
  "concacaf nations league": "Liga de Naciones de CONCACAF",
  "concacaf champions league": "Copa de Campeones de CONCACAF",
  "concacaf champions cup": "Copa de Campeones de CONCACAF",
  "conmebol libertadores": "Copa Libertadores",
  "conmebol sudamericana": "Copa Sudamericana",
  "conmebol recopa": "Recopa Sudamericana",
  "conmebol - uefa finalissima": "Finalissima",
  "conmebol/uefa finalissima": "Finalissima",
  "conmebol u20": "Sudamericano Sub-20",
  "conmebol u17": "Sudamericano Sub-17",
  "world cup - qualification concacaf": "Eliminatorias Mundialistas",
  "world cup - qualification south america": "Eliminatorias Mundialistas",
  "world cup - qualification europe": "Eliminatorias Mundialistas",
  "world cup - qualification africa": "Eliminatorias Mundialistas",
  "world cup - qualification asia": "Eliminatorias Mundialistas",
  "olympics men": "Juegos Ol\xEDmpicos",
  "olympics women": "Juegos Ol\xEDmpicos",
  friendlies: "Amistosos",
  "friendlies women": "Amistosos",
  "friendlies clubs": "Amistosos de clubes",
  "coppa italia": "Copa Italia",
  "dfb pokal": "Copa de Alemania",
  "schweizer pokal": "Copa de Suiza",
  "saudi league": "Liga Saud\xED",
  other: "Otra",
  trophy: "Trofeo"
};
var NAMES = { countries, teams, leagues, zones, terms };

// src/words/es.ts
var phrases = {
  /* ---------- Around the app ---------- */
  "My Week": "Mi semana",
  Tables: "Tablas",
  News: "Noticias",
  Following: "Siguiendo",
  Apps: "Apps",
  Settings: "Configuraci\xF3n",
  "Pitchside: your week in soccer": "Pitchside: tu semana de f\xFAtbol",
  "Main menu": "Men\xFA principal",
  "Pitchside home": "Inicio de Pitchside",
  "Try again": "Intentar de nuevo",
  "Can't reach the schedule right now. This is your week as you last saw it.": "No pudimos conectar con el calendario de partidos. Esta es tu semana como la viste la \xFAltima vez.",
  "Can't load your games right now. Check your connection, then tap Refresh.": "No pudimos cargar tus partidos. Revisa tu conexi\xF3n y toca Actualizar.",
  "Check your connection and try again.": "Revisa tu conexi\xF3n e intenta de nuevo.",
  "Loading\u2026": "Cargando\u2026",
  "Something went wrong here": "Algo sali\xF3 mal aqu\xED",
  "Your teams and apps are safe. Try this page again, or go back to your week.": "Tus equipos y tus apps est\xE1n a salvo. Intenta abrir esta p\xE1gina de nuevo o vuelve a tu semana.",
  On: "S\xED",
  Off: "No",
  Add: "Agregar",
  Added: "Agregado",
  Share: "Compartir",
  Calendar: "Calendario",
  All: "Todo",
  Hide: "Ocultar",
  /* ---------- Days and times ---------- */
  Today: "Hoy",
  Tomorrow: "Ma\xF1ana",
  Yesterday: "Ayer",
  Tonight: "Esta noche",
  today: "hoy",
  tomorrow: "ma\xF1ana",
  tonight: "esta noche",
  "on {weekday}": "el {weekday}",
  "Starting now": "Ya empieza",
  "In {n} min": "En {n} min",
  "In {n} hr": "En {n} h",
  "In {n} days": "En {n} d\xEDas",
  "just now": "hace un momento",
  "{n} min ago": "hace {n} min",
  "{n} hr ago": "hace {n} h",
  "{n} days ago": "hace {n} d\xEDas",
  "{n}m": "{n} min",
  "{n}h": "{n} h",
  "{n}d": "{n} d",
  "{city} time": "hora de {city}",
  "{first} to {last}": "{first} a {last}",
  "{first} to {last}|days": "del {first} al {last}",
  /* ---------- A game ---------- */
  Live: "En vivo",
  live: "en vivo",
  LIVE: "EN VIVO",
  "LIVE|clock": "VIVO",
  "Live now": "En vivo",
  Played: "Jugado",
  "Last result": "\xDAltimo resultado",
  "Next up": "Pr\xF3ximo",
  Upcoming: "Pr\xF3ximo",
  Final: "Final",
  Replay: "Repetici\xF3n",
  Unknown: "Por confirmar",
  FT: "Final",
  HT: "MT",
  AET: "TE",
  Pens: "Pen.",
  PENS: "PEN.",
  BREAK: "PAUSA",
  "Full time": "Final",
  "After extra time": "Tras tiempo extra",
  "After penalties": "Tras penales",
  Postponed: "Pospuesto",
  Cancelled: "Cancelado",
  Abandoned: "Suspendido",
  "Time TBD": "Hora por definir",
  Home: "Local",
  Away: "Visitante",
  v: "vs",
  vs: "vs",
  Moved: "Nueva hora",
  "Moved, was {time}": "Nueva hora, antes {time}",
  "Was {day} {time}": "Antes: {day}, {time}",
  "Must-watch": "Imperdible",
  "Score hidden": "Marcador oculto",
  "Save to catch up later": "Guardar para ver despu\xE9s",
  "Remove from catch up later": "Quitar de la lista para ver despu\xE9s",
  "Save for later and hide the score": "Guardar para despu\xE9s y ocultar el marcador",
  "Saved. The score stays hidden until you mark it watched": "Guardado. El marcador sigue oculto hasta que digas que ya lo viste",
  /* ---------- My Week ---------- */
  "Your week in soccer": "Tu semana de f\xFAtbol",
  "Kickoffs in {zone}": "Horarios: {zone}",
  "Show scores": "Ver marcadores",
  "Hide scores": "Ocultar marcadores",
  "No games this week": "Sin partidos esta semana",
  "Nothing else this week": "Nada m\xE1s esta semana",
  "Next: {game}, {day}, {competition}.": "Lo que sigue: {game}, {day}, {competition}.",
  "Nothing you follow plays in the next seven days.": "Nada de lo que sigues juega en los pr\xF3ximos siete d\xEDas.",
  "Since your last visit": "Desde tu \xFAltima visita",
  "Got it": "Entendido",
  "{matchup} is postponed": "{matchup} se pospuso",
  "{matchup} moved to {time} (was {before})": "{matchup} ahora es a las {time} (era a las {before})",
  "{matchup} moved to {day} at {time} (was {before})": "{matchup} se pas\xF3 al {day} a las {time} (era el {before})",
  "{matchup} changed": "{matchup} cambi\xF3",
  "What you follow": "Lo que sigues",
  "You follow": "Sigues",
  "Next game for everything you follow": "El pr\xF3ximo partido de todo lo que sigues",
  "Next {date}": "Pr\xF3x. {date}",
  "No date yet": "Sin fecha",
  "No game": "Sin partido",
  "Your week in numbers": "Tu semana en n\xFAmeros",
  Games: "Partidos",
  Overlapping: "A la vez",
  "{n} on {service}": "{n} en {service}",
  "{n} need {service}": ["{n} necesita {service}", "{n} necesitan {service}"],
  "{n} with the channel not set yet": "{n} con el canal por definir",
  "{n} on one of two services": "{n} en uno de dos servicios",
  "{n} with no U.S. listing yet": "{n} sin canal en EE. UU. todav\xEDa",
  "{n} not listed for {place} yet": "{n} sin confirmar en {place} todav\xEDa",
  "Share my week": "Compartir mi semana",
  "Share my week|button": "Compartir",
  "My apps": "Mis apps",
  "Catch up later": "Para ver despu\xE9s",
  "Watched it. Show the score": "Ya lo vi. Mostrar el marcador",
  "Who do you follow?": "\xBFA qui\xE9n sigues?",
  "Pick your clubs, countries or whole competitions, and their games fill this page.": "Elige tus clubes, selecciones o competencias completas y sus partidos llenar\xE1n esta p\xE1gina.",
  "Choose teams": "Elegir equipos",
  "Loading the games\u2026": "Cargando los partidos\u2026",
  "This week or results": "Esta semana o resultados",
  "This week": "Esta semana",
  Results: "Resultados",
  "Filter by competition": "Filtrar por competencia",
  "No results in the last {n} days.": "Sin resultados en los \xFAltimos {n} d\xEDas.",
  "No {competition} results in the last {n} days.": "Sin resultados de {competition} en los \xFAltimos {n} d\xEDas.",
  "Results from the last {n} days.": "Resultados de los \xFAltimos {n} d\xEDas.",
  "No games in the next seven days.": "Sin partidos en los pr\xF3ximos siete d\xEDas.",
  "No {competition} games in the next seven days.": "Sin partidos de {competition} en los pr\xF3ximos siete d\xEDas.",
  "Earlier this week": "Ya jugados esta semana",
  "Updated {ago}": "Actualizado {ago}",
  "Updated {ago}, except a few games": "Actualizado {ago}, menos algunos partidos",
  "Saved {ago}": "Guardado {ago}",
  Refresh: "Actualizar",
  "Refreshing\u2026": "Actualizando\u2026",
  "Pitchside shows no video itself. Buttons open the app or channel.": "Pitchside no transmite video. Los botones abren la app o el canal.",
  /* ---------- Where to watch ---------- */
  "Where to watch": "D\xF3nde ver",
  "In your apps": "En tus apps",
  "in your apps": "en tus apps",
  "Not in your apps": "No est\xE1 en tus apps",
  "not in your apps": "no est\xE1 en tus apps",
  "In your apps \xB7 {service}": "En tus apps \xB7 {service}",
  "Free on {service}": "Gratis en {service}",
  "Needs {service}": "Necesitas {service}",
  "On {channel}": "En {channel}",
  Free: "Gratis",
  free: "gratis",
  "Always free": "Siempre gratis",
  "Selected games": "Algunos partidos",
  "With your {package}": "Con tu {package}",
  Spanish: "En espa\xF1ol",
  "Spanish|audio": "en espa\xF1ol",
  "French|audio": "en franc\xE9s",
  "Spanish-language.": "En espa\xF1ol.",
  "French-language.": "En franc\xE9s.",
  "Commentary in English or Spanish.": "Con narraci\xF3n en ingl\xE9s o en espa\xF1ol.",
  Commentary: "Narraci\xF3n",
  "When a game comes in more than one language, this one goes first.": "Cuando un partido se transmite en m\xE1s de un idioma, este va primero.",
  "English|voice": "Ingl\xE9s",
  "Spanish|voice": "Espa\xF1ol",
  "French|voice": "Franc\xE9s",
  "Either|voice": "Cualquiera",
  "{channel} (on {package})": "{channel} (en {package})",
  "{channel} (with {package})": "{channel} (con {package})",
  "{either} \xB7 not set yet": "{either} \xB7 por definir",
  "{either} (channel not set yet)": "{either} (canal por definir)",
  "Usually on {service}": "Suele ir en {service}",
  "{service} (not confirmed)": "{service} (sin confirmar)",
  "Usually here. Not confirmed for this game.": "Suele ir aqu\xED. Este partido no est\xE1 confirmado.",
  "{app} has every game of this competition.": "{app} tiene todos los partidos de esta competencia.",
  "not confirmed yet": "por confirmar",
  "No U.S. listing yet": "Sin canal en EE. UU. todav\xEDa",
  "Not listed for Canada yet": "Sin confirmar en Canad\xE1",
  "Not listed for Mexico yet": "Sin confirmar en M\xE9xico",
  "Find where to watch": "Buscar d\xF3nde verlo",
  "Watch free on {service}": "Ver gratis en {service}",
  "Check {service}": "Conocer {service}",
  "See the options": "Ver opciones",
  "Open in {service}": "Abrir en {service}",
  "Open {service}": "Abrir {service}",
  "Search for it": "Buscarlo",
  "{competition} where to watch": "{competition} d\xF3nde ver",
  "Shows some games of this competition. Not confirmed for this one.": "Pasa algunos partidos de esta competencia. Este no est\xE1 confirmado.",
  "No subscription needed.": "No necesitas suscripci\xF3n.",
  "Included with {package}, which you marked as yours. Watch in the {app} app, signed in with {package}.": "Viene incluido con {package}, que marcaste como tuyo. M\xEDralo en la app de {app}, entrando con tu cuenta de {package}.",
  "On {package}, which you marked as yours. We can't check your account.": "Est\xE1 en {package}, que marcaste como tuyo. No podemos revisar tu cuenta.",
  "On a service you marked as yours. We can't check your account.": "Est\xE1 en un servicio que marcaste como tuyo. No podemos revisar tu cuenta.",
  "A TV channel. Carried by {list}.": "Es un canal de TV. Viene en {list}.",
  "Not in your apps. Also inside {list}.": "No est\xE1 en tus apps. Tambi\xE9n viene en {list}.",
  "Named in the listing for this game. We don't know this outlet well enough to say what it costs.": "As\xED aparece en la gu\xEDa de este partido. No conocemos bien este canal, as\xED que no podemos decirte cu\xE1nto cuesta.",
  "A TV channel. Needs an antenna or a TV package.": "Es un canal de TV. Necesitas antena o un paquete de TV.",
  "Not in your apps.": "No est\xE1 en tus apps.",
  "No channel or app in {place} has been listed for this game yet.": "Todav\xEDa no aparece ning\xFAn canal ni app en {place} para este partido.",
  "From the {who} schedule, read on {day}.": "Seg\xFAn el calendario de {who}, consultado el {day}.",
  "From the {who} schedule.": "Seg\xFAn el calendario de {who}.",
  "Listed for this game.": "Confirmado en la gu\xEDa de este partido.",
  "These two share the competition in {place}, so check which one has this game.": "Estos dos se reparten la competencia en {place}: revisa cu\xE1l tiene este partido.",
  "Only some games of this competition are shown in {place}. Check whether this is one of them.": "En {place} solo pasan algunos partidos de esta competencia. Revisa si este es uno de ellos.",
  "There is no list of channels game by game here yet, so check before kickoff.": "Aqu\xED todav\xEDa no hay una lista de canales partido por partido, as\xED que revisa antes de que empiece.",
  "The broadcaster has not said which of these gets this game yet. That usually comes about a week ahead.": "La televisora todav\xEDa no dice en cu\xE1l de estos va el partido. Suele anunciarlo una semana antes.",
  "Only some games of this competition are shown in {place}, and this one is not listed yet.": "En {place} solo pasan algunos partidos de esta competencia, y este todav\xEDa no aparece.",
  "The listing for this game is not out yet.": "La gu\xEDa de este partido todav\xEDa no sale.",
  "No listing named a channel for this game.": "Ninguna gu\xEDa public\xF3 el canal de este partido.",
  "{app} has this game whatever happens. The TV channel usually comes about a week ahead.": "{app} tiene este partido pase lo que pase. El canal de TV se suele anunciar una semana antes.",
  "This competition's usual U.S. home.": "Aqu\xED se transmite normalmente esta competencia en Estados Unidos.",
  "This competition's usual home in Canada.": "Aqu\xED se transmite normalmente esta competencia en Canad\xE1.",
  "This competition's usual home in Mexico.": "Aqu\xED se transmite normalmente esta competencia en M\xE9xico.",
  "Channels in {place}, last checked {day}. Add what you have on <a>My apps</a> and every game says whether you can watch it.": "Canales en {place}, revisados el {day}. Agrega lo que tienes en <a>Mis apps</a> y cada partido te dir\xE1 si puedes verlo.",
  /* ---------- The game's page ---------- */
  "Loading this game\u2026": "Cargando el partido\u2026",
  "This game didn't load": "El partido no carg\xF3",
  "Game not found": "No encontramos el partido",
  "That link doesn't point at a game we can find.": "Ese enlace no lleva a ning\xFAn partido que podamos encontrar.",
  "Back to My Week": "Volver a Mi semana",
  "your teams' games, in your time zone, with where to watch.": "los partidos de tus equipos, en tu hora y con d\xF3nde verlos.",
  "Get started": "Empezar",
  "Game details": "Detalles del partido",
  "Match|tab": "Partido",
  "Watch|tab": "Ver",
  "Lineups|tab": "Alineaci\xF3n",
  "Table|tab": "Tabla",
  "Find highlights on YouTube": "Buscar el resumen en YouTube",
  "{matchup} highlights {date}": "{matchup} resumen {date}",
  "This is taking longer than usual.": "Est\xE1 tardando m\xE1s de lo normal.",
  "This game is covered": "Este partido est\xE1 oculto",
  "You saved it to watch later. The score, goals and stats stay covered until then.": "Lo guardaste para verlo despu\xE9s. El marcador, los goles y las estad\xEDsticas siguen ocultos hasta entonces.",
  "You have scores hidden. The goals, cards and stats would give this one away.": "Tienes los marcadores ocultos. Los goles, las tarjetas y las estad\xEDsticas te contar\xEDan el resultado.",
  "Show this game": "Mostrar este partido",
  "Loading what happened\u2026": "Cargando lo que pas\xF3\u2026",
  "Goals and stats didn't load. Check your connection and try again.": "Los goles y las estad\xEDsticas no cargaron. Revisa tu conexi\xF3n e intenta de nuevo.",
  "Nothing to report yet. Goals, cards and substitutions appear here as they happen.": "Todav\xEDa no hay nada que contar. Los goles, las tarjetas y los cambios aparecen aqu\xED conforme pasan.",
  "There is no goal-by-goal record for this game. The big leagues have the most detail.": "No hay registro gol por gol de este partido. Las ligas grandes son las que tienen m\xE1s detalle.",
  "Refreshes every minute, and as soon as the score changes.": "Se actualiza cada minuto y en cuanto cambia el marcador.",
  Events: "Jugadas",
  Stats: "Estad\xEDsticas",
  Goal: "Gol",
  "Penalty goal": "Gol de penal",
  "Own goal": "Autogol",
  "Missed penalty": "Penal fallado",
  "Yellow card": "Tarjeta amarilla",
  "Red card": "Tarjeta roja",
  Substitution: "Cambio",
  "Video review": "Revisi\xF3n del VAR",
  Event: "Jugada",
  "for {player}": "por {player}",
  "assist {player}": "asistencia de {player}",
  penalty: "de penal",
  "penalty missed": "fall\xF3 el penal",
  "own goal": "autogol",
  Possession: "Posesi\xF3n",
  "Expected goals (xG)": "Goles esperados (xG)",
  Shots: "Tiros",
  "Shots on target": "Tiros a gol",
  "Shots off target": "Tiros desviados",
  "Blocked shots": "Tiros bloqueados",
  "Shots from inside the box": "Tiros dentro del \xE1rea",
  "Shots from outside the box": "Tiros fuera del \xE1rea",
  Corners: "Tiros de esquina",
  Fouls: "Faltas",
  Offsides: "Fueras de lugar",
  "Yellow cards": "Tarjetas amarillas",
  "Red cards": "Tarjetas rojas",
  Saves: "Atajadas",
  "Goals prevented": "Goles evitados",
  Passes: "Pases",
  "Passes completed": "Pases completados",
  "Pass accuracy": "Precisi\xF3n de pases",
  "Free kicks": "Tiros libres",
  Lineups: "Alineaciones",
  "Checking for lineups\u2026": "Buscando las alineaciones\u2026",
  "Not announced yet. Lineups usually appear about an hour before kickoff.": "Todav\xEDa no se anuncian. Las alineaciones suelen salir una hora antes del partido.",
  "No lineups were published for this game.": "No se publicaron alineaciones de este partido.",
  "Formations are as published by the clubs. Smaller leagues may not have them.": "Las formaciones son las que publican los clubes. Las ligas chicas no siempre las tienen.",
  "{n} of 11 named so far": "{n} de 11 hasta ahora",
  "{n} named": "{n} jugadores",
  Pitch: "Cancha",
  List: "Lista",
  "Bench ({n})": "Banca ({n})",
  "Hide bench": "Ocultar banca",
  GK: "POR",
  DEF: "DEF",
  MID: "MED",
  FWD: "DEL",
  "Add to your calendar": "Agregar a tu calendario",
  "Adds this one game, in your time zone, with where to watch in the notes. If the time moves, add it again.": "Agrega solo este partido, en tu hora y con d\xF3nde verlo en las notas. Si cambia de hora, agr\xE9galo de nuevo.",
  "Add this game": "Agregar este partido",
  "Or get <a>every game of your teams</a> in a calendar that keeps itself up to date.": "O ten <a>todos los partidos de tus equipos</a> en un calendario que se actualiza solo.",
  /* ---------- Tables ---------- */
  Table: "Tabla",
  "Table and form": "Tabla y racha",
  "Search a league, country or club": "Busca una liga, un pa\xEDs o un club",
  "Leagues and cups": "Ligas y copas",
  "Looking through every league\u2026": "Buscando en todas las ligas\u2026",
  "The full list of leagues needs a connection. Clubs saved on this phone can still be found.": "La lista completa de ligas necesita conexi\xF3n. Los clubes guardados en este tel\xE9fono s\xED se pueden buscar.",
  "No table found for \u201C{words}\u201D. Try the league's name, or its country.": "No encontramos ninguna tabla con \u201C{words}\u201D. Prueba con el nombre de la liga o el de su pa\xEDs.",
  "Choose a table": "Elige una tabla",
  "Loading the table\u2026": "Cargando la tabla\u2026",
  "The table didn't load. Check your connection and try again.": "La tabla no carg\xF3. Revisa tu conexi\xF3n e intenta de nuevo.",
  "This competition has no table, or its first games haven't been played yet.": "Esta competencia no tiene tabla, o todav\xEDa no se juegan sus primeros partidos.",
  "{competition} has no table: either it is a knockout competition, or its first games haven't been played yet.": "{competition} no tiene tabla: o es de eliminaci\xF3n directa, o todav\xEDa no se juegan sus primeros partidos.",
  "The table is covered": "La tabla est\xE1 oculta",
  "Show the table": "Mostrar la tabla",
  "Points and recent form can give results away, and you have scores hidden.": "Los puntos y la racha pueden contar los resultados, y tienes los marcadores ocultos.",
  "You saved this game for later. The table can give the result away.": "Guardaste este partido para despu\xE9s. La tabla puede contarte el resultado.",
  "You saved a {competition} game for later, and the table can give its result away.": "Guardaste un partido de {competition} para despu\xE9s, y la tabla puede contarte el resultado.",
  "{competition} table": "Tabla de {competition}",
  "{season} table": "Tabla {season}",
  "{season} season": "temporada {season}",
  "What the table shows": "Qu\xE9 muestra la tabla",
  "Full table": "Tabla completa",
  "Last five": "\xDAltimos cinco",
  "your clubs highlighted": "tus clubes resaltados",
  "Latest game on the right.": "El \xFAltimo partido, a la derecha.",
  "{season} season. Form reads left to right, latest game last. The table can take a few hours to catch up after the final whistle.": "Temporada {season}. La racha se lee de izquierda a derecha, con el \xFAltimo partido al final. La tabla puede tardar unas horas en actualizarse despu\xE9s del silbatazo final.",
  "{place} \xB7 {points} pts \xB7 {played} played": "{place} \xB7 {points} pts \xB7 {played} jugados",
  "Not in this table": "No est\xE1 en esta tabla",
  "What the colors mean": "Qu\xE9 significan los colores",
  Position: "Posici\xF3n",
  Club: "Club",
  "Games played": "Partidos jugados",
  "P|played": "PJ",
  Won: "Ganados",
  "W|won": "G",
  Drawn: "Empatados",
  "D|drew": "E",
  Lost: "Perdidos",
  "L|lost": "P",
  "Goal difference": "Diferencia de goles",
  GD: "DG",
  Points: "Puntos",
  Pts: "Pts",
  won: "gan\xF3",
  drew: "empat\xF3",
  lost: "perdi\xF3",
  "Last {n} games, latest last: {results}": "\xDAltimos {n} partidos, el m\xE1s reciente al final: {results}",
  Relegation: "Descenso",
  "Relegation group": "Grupo por el descenso",
  "Relegation playoff": "Playoff por el descenso",
  "Title group": "Grupo por el t\xEDtulo",
  Promotion: "Ascenso",
  "Promotion playoff": "Playoff de ascenso",
  "Promotion playoffs": "Playoffs de ascenso",
  Playoffs: "Playoffs",
  "Playoffs|Mexico": "Liguilla",
  "Wild card round": "Ronda Wild Card",
  "Knockout playoffs": "Repechaje",
  "Knockout stage": "Eliminaci\xF3n directa",
  "Round of 32": "Dieciseisavos de final",
  "Round of 16": "Octavos de final",
  Quarterfinals: "Cuartos de final",
  Semifinals: "Semifinales",
  "{competition} qualifying": "Fase previa de la {competition}",
  "European qualifying": "Fase previa europea",
  "European playoff": "Playoff por Europa",
  "Champions League": "Champions League",
  "Europa League": "Europa League",
  "Conference League": "Conference League",
  "Champions Cup": "Copa de Campeones",
  "AFC Champions League": "Champions League de la AFC",
  "AFC Champions League Two": "Champions League Two de la AFC",
  /* ---------- Following ---------- */
  Follow: "Seguir",
  "Following|state": "Siguiendo",
  "Follow all": "Seguir toda",
  "Unfollow {name}": "Dejar de seguir a {name}",
  "Tap to unfollow": "Toca para dejar de seguir",
  "Pick a club, a country or a competition to start your week.": "Elige un club, una selecci\xF3n o una competencia para armar tu semana.",
  "Tap one to add or remove it.": "Toca uno para agregarlo o quitarlo.",
  "Search any club, country or league": "Busca un club, una selecci\xF3n o una liga",
  Leagues: "Ligas",
  "All leagues": "Todas las ligas",
  Competitions: "Competencias",
  Competition: "Competencia",
  Players: "Jugadores",
  "National teams": "Selecciones",
  Clubs: "Clubes",
  "Men's or women's national teams": "Selecciones varoniles o femeniles",
  Men: "Varonil",
  Women: "Femenil",
  "Follow a whole competition and every game in it lands in your week.": "Sigue una competencia completa y todos sus partidos entran en tu semana.",
  Continental: "Continentales",
  "Women's soccer": "F\xFAtbol femenil",
  Cups: "Copas",
  "Every game in a league": "Todos los partidos de una liga",
  "Country or league: Argentina, Saudi, Denmark\u2026": "Pa\xEDs o liga: Argentina, Dinamarca\u2026",
  "Search leagues": "Buscar ligas",
  "Loading every league\u2026": "Cargando todas las ligas\u2026",
  Found: "Encontradas",
  Popular: "Populares",
  "No league found. Try the country's name.": "No encontramos esa liga. Prueba con el nombre del pa\xEDs.",
  "{n} leagues and cups, men's and women's. \u201CFollow all\u201D adds every game; \u201CClubs\u201D lets you pick teams.": "{n} ligas y copas, varoniles y femeniles. \u201CSeguir toda\u201D agrega todos los partidos; \u201CClubes\u201D te deja elegir equipos.",
  "Loading national teams\u2026": "Cargando selecciones\u2026",
  "Loading clubs\u2026": "Cargando clubes\u2026",
  "These are the clubs saved on this phone. The full list needs a connection.": "Estos son los clubes guardados en este tel\xE9fono. La lista completa necesita conexi\xF3n.",
  "Nothing found for \u201C{words}\u201D. Try the city, the country or the full name.": "Nada con \u201C{words}\u201D. Prueba con la ciudad, el pa\xEDs o el nombre completo.",
  "No clubs to show yet. Check your connection and try again.": "Todav\xEDa no hay clubes que mostrar. Revisa tu conexi\xF3n e intenta de nuevo.",
  "Up to {max} players. You'll get their season numbers, injury news and headlines. {n}/{max} so far.": "Hasta {max} jugadores. Ver\xE1s sus n\xFAmeros de la temporada, sus lesiones y sus noticias. Llevas {n} de {max}.",
  "Up to {max} players. You'll get their season numbers and injury news. {n}/{max} so far.": "Hasta {max} jugadores. Ver\xE1s sus n\xFAmeros de la temporada y sus lesiones. Llevas {n} de {max}.",
  "That is the most Pitchside holds. Take one off the list to add another.": "Es el m\xE1ximo de Pitchside. Quita uno de la lista para agregar a otro.",
  "You follow {n} players, the most Pitchside holds. Take one off <a>your list</a> to add this one.": "Sigues a {n} jugadores, el m\xE1ximo de Pitchside. Quita uno de <a>tu lista</a> para agregar a este.",
  Full: "Lleno",
  "Your players": "Tus jugadores",
  "Search a player (4+ letters)": "Busca un jugador (4 letras o m\xE1s)",
  "Search players": "Buscar jugadores",
  "Searching\u2026": "Buscando\u2026",
  "No player found. Try the full name.": "No encontramos a ese jugador. Prueba con el nombre completo.",
  "From your clubs": "De tus clubes",
  Squad: "Plantel",
  "Loading squad\u2026": "Cargando el plantel\u2026",
  /* ---------- A player ---------- */
  "This player didn't load": "El jugador no carg\xF3",
  "Player not found": "No encontramos al jugador",
  "That link doesn't point at a player we can find.": "Ese enlace no lleva a ning\xFAn jugador que podamos encontrar.",
  "Back to Following": "Volver a Siguiendo",
  "age {n}": "{n} a\xF1os",
  Injured: "Lesionado",
  "Listed as injured.": "Aparece como lesionado.",
  "Was doubtful for the {day} game{reason}.": "Estuvo en duda para el partido del {day}{reason}.",
  "Doubtful for the {day} game{reason}.": "En duda para el partido del {day}{reason}.",
  "Missed the {day} game{reason}.": "Se perdi\xF3 el partido del {day}{reason}.",
  "Out of the {day} game{reason}.": "Baja para el partido del {day}{reason}.",
  Goals: "Goles",
  G: "G",
  Assists: "Asistencias",
  A: "A",
  Rating: "Nota",
  Rtg: "Nota",
  "{rating} avg": "nota {rating}",
  "Average rating out of 10": "Calificaci\xF3n promedio sobre 10",
  Minutes: "Minutos",
  Min: "Min",
  "Per game": "Por partido",
  Caps: "Partidos",
  "No numbers yet": "Sin n\xFAmeros",
  Season: "Temporada",
  "Loading this season\u2026": "Cargando la temporada\u2026",
  "This season's numbers didn't load": "Los n\xFAmeros de la temporada no cargaron",
  "{season} season, club games only": "Temporada {season}, solo partidos con su club",
  "No games on record for the {season} season.": "Sin partidos registrados en la temporada {season}.",
  "By competition, {season}": "Por competencia, {season}",
  "With the national team included": "Contando a la selecci\xF3n",
  "In all": "En total",
  "{n} of {shots} on target": "{n} de {shots} a gol",
  Career: "Carrera",
  "Adding up {seasons}\u2026": "Sumando {seasons}\u2026",
  "career goals": "goles en su carrera",
  "{club} club + {country} country": "{club} con clubes + {country} con su selecci\xF3n",
  "Club career": "Con clubes",
  "National team": "Con la selecci\xF3n",
  "Games and goals: Wikipedia.": "Partidos y goles: Wikipedia.",
  "Games and goals: Wikipedia, updated {day}.": "Partidos y goles: Wikipedia, al {day}.",
  "Every competition, senior national team only.": "Cuenta todas las competencias; de la selecci\xF3n, solo la mayor.",
  "From our match data since {year} ({seasons}), competitive games only.": "De nuestros datos desde {year} ({seasons}), solo partidos oficiales.",
  Country: "Selecci\xF3n",
  "{year} to now": "desde {year}",
  Honors: "T\xEDtulos",
  "And {n} more.": "Y {n} m\xE1s.",
  "{team} next": "Lo que sigue: {team}",
  "In the news": "En las noticias",
  "No recent headlines mention {player}.": "Ning\xFAn titular reciente menciona a {player}.",
  "They can give away a result you have hidden.": "Pueden contarte un resultado que tienes oculto.",
  "Season totals are shown even with scores hidden; they don't reveal any single result.": "Los totales de la temporada se ven aunque ocultes los marcadores: no revelan ning\xFAn resultado.",
  /* ---------- News ---------- */
  "Your teams": "Tus equipos",
  "All soccer": "Todo el f\xFAtbol",
  "Loading headlines\u2026": "Cargando titulares\u2026",
  "Headlines didn't load. Check your connection and try again.": "Los titulares no cargaron. Revisa tu conexi\xF3n e intenta de nuevo.",
  "Headlines are covered": "Los titulares est\xE1n ocultos",
  "You have scores hidden, and headlines give results away.": "Tienes los marcadores ocultos, y los titulares cuentan los resultados.",
  "Show headlines": "Mostrar titulares",
  "{n} headlines held back": ["{n} titular oculto", "{n} titulares ocultos"],
  "They name a club in a game you saved for later.": ["Menciona a un club de un partido que guardaste para despu\xE9s.", "Mencionan a un club de un partido que guardaste para despu\xE9s."],
  "Show them": ["Mostrarlo", "Mostrarlos"],
  "Nothing about your teams in the latest headlines. Try All soccer.": "Nada de tus equipos en los \xFAltimos titulares. Prueba en Todo el f\xFAtbol.",
  "No headlines right now.": "No hay titulares en este momento.",
  "Headlines and pictures from {sources}. Tapping opens the story on their site.": "Titulares e im\xE1genes de {sources}. Al tocar una nota, se abre en su sitio.",
  /* ---------- Tonight on your apps ---------- */
  "{day} on your apps": "{day} en tus apps",
  "Tell it what you pay for, and it lists every game you can watch": "Dile qu\xE9 apps pagas y te da la lista de todo lo que puedes ver",
  "Every game you can watch with what you have": "Todos los partidos que puedes ver con lo que tienes",
  "Nothing more today. See the days ahead": "Nada m\xE1s por hoy. Mira los d\xEDas que vienen",
  "{n} on now": "{n} en vivo",
  "at {time}": "a las {time}",
  "first at {time}": "el primero a las {time}",
  "Every game you can watch with what you already have, whoever is playing.": "Todos los partidos que puedes ver con lo que ya tienes, juegue quien juegue.",
  Day: "D\xEDa",
  Morning: "En la ma\xF1ana",
  Afternoon: "En la tarde",
  Evening: "En la noche",
  "Tell Pitchside what you pay for": "Dile a Pitchside qu\xE9 apps pagas",
  "Until then this page can only show the free games.": "Mientras tanto, esta p\xE1gina solo puede mostrar los partidos gratis.",
  "Add my apps": "Agregar mis apps",
  "These games didn't load": "Los partidos no cargaron",
  "Filter by app": "Filtrar por app",
  "No free games {when}": "No hay partidos gratis {when}",
  "Nothing on your apps {when}": "Nada en tus apps {when}",
  "Nothing more on your apps {when}": "Nada m\xE1s en tus apps {when}",
  "{games} on other services, below.": "{games} en otros servicios, aqu\xED abajo.",
  "We know of no other games to watch then.": "No sabemos de m\xE1s partidos para ver ese d\xEDa.",
  "See tomorrow": "Ver ma\xF1ana",
  "See {weekday}": "Ver el {weekday}",
  /* ---------- One app's games, and the free ones ---------- */
  "Free this weekend": "Gratis este fin de semana",
  "Free this week": "Gratis esta semana",
  "{service} this weekend": "{service} este fin de semana",
  "{service} this week": "{service} esta semana",
  "Games on free apps, and on broadcast TV you can get with an antenna.": "Partidos en apps gratis y en TV abierta, que se ve con una antena.",
  "Every game on the channels that {service} carries.": "Todos los partidos de los canales que incluye {service}.",
  "Every game {service} shows, whoever is playing.": "Todos los partidos que transmite {service}, juegue quien juegue.",
  "Choose an app": "Elige una app",
  "Which days": "Qu\xE9 d\xEDas",
  Weekend: "Fin de semana",
  "7 days": "7 d\xEDas",
  "Nothing free that we know of": "Nada gratis, que sepamos",
  "Nothing on {service} that we know of": "Nada en {service}, que sepamos",
  "Some games below could still land there.": "Algunos de los partidos de abajo todav\xEDa podr\xEDan ir ah\xED.",
  "Channels are often named only a few days before the game.": "Muchas veces el canal se anuncia pocos d\xEDas antes del partido.",
  "See the next 7 days": "Ver los pr\xF3ximos 7 d\xEDas",
  "{service} may get these. The broadcaster decides about a week ahead.": "Podr\xEDan ir por {service}. Se decide m\xE1s o menos una semana antes.",
  "{service} shares this competition with another service, so check which one has the game.": "{service} comparte esta competencia con otro servicio, as\xED que revisa cu\xE1l tiene el partido.",
  "Maybe on {service}": "Tal vez en {service}",
  "Do you have {service}?": "\xBFTienes {service}?",
  "Add it, and its games count as yours all over the app.": "Agr\xE9gala y sus partidos contar\xE1n como tuyos en toda la app.",
  Antenna: "Antena",
  "Everything on {service} this week": "Todo lo de {service} esta semana",
  "Games anyone can watch": "Partidos que cualquiera puede ver",
  /* ---------- Before a game ---------- */
  "Preview|tab": "Previa",
  "Who is out": "Qui\xE9n no juega",
  "Past meetings": "Enfrentamientos anteriores",
  "Checking who is out\u2026": "Revisando qui\xE9n no juega\u2026",
  "The list of injured players didn't load.": "La lista de lesionados no carg\xF3.",
  "Nobody is on the list yet. Names come in the days before a game, and smaller competitions have no list.": "Todav\xEDa no hay nadie en la lista. Los nombres llegan en los d\xEDas previos, y las competencias chicas no tienen lista.",
  "Nobody was on the list for this game.": "No hab\xEDa nadie en la lista de este partido.",
  "The list fills up in the days before the game.": "La lista se va completando en los d\xEDas previos al partido.",
  "Nobody on the list": "Nadie en la lista",
  Out: "Bajas",
  Doubtful: "En duda",
  "Missed the last game": "No jugaron el \xFAltimo partido",
  "Looking up past meetings\u2026": "Buscando enfrentamientos anteriores\u2026",
  "Past meetings didn't load.": "Los enfrentamientos anteriores no cargaron.",
  "We know of no earlier game between these two.": "No sabemos de ning\xFAn partido anterior entre estos dos.",
  Draws: "Empates",
  "Wins in the last {n} games": "Victorias en los \xFAltimos {n} partidos",
  Show: "Ver",
  "Show {n} more": "Ver {n} m\xE1s",
  "{team} on penalties": "{team} en penales",
  /* ---------- Worth your time? ---------- */
  "Worth my time?": "\xBFVale la pena verlo?",
  "Having a look, without telling you\u2026": "Lo revisamos sin contarte nada\u2026",
  "Yes. Don't miss this one.": "S\xED. No te lo pierdas.",
  "Yes, it's a good game.": "S\xED, es un buen partido.",
  "The highlights will do.": "Con el resumen basta.",
  "Worked out from the goals and chances. It says nothing about the score.": "Se calcula con los goles y las llegadas. No dice nada del marcador.",
  /* ---------- The card of a shared link ---------- */
  "See where to watch it": "Mira d\xF3nde verlo",
  "Open it to see the game in your own time zone.": "\xC1brelo para ver el partido en tu hora local.",
  /* ---------- The weekend as a picture ---------- */
  "My weekend in soccer": "Mi fin de semana de f\xFAtbol",
  "And {games} more": "Y {games} m\xE1s",
  "A picture of your weekend": "Una imagen de tu fin de semana",
  "Your games with their times and channels, ready for the group chat.": "Tus partidos con su hora y su canal, para el chat del grupo.",
  "None of your teams plays this weekend. When one does, the picture appears here.": "Ninguno de tus equipos juega este fin de semana. Cuando juegue alguno, la imagen aparece aqu\xED.",
  "Drawing your weekend\u2026": "Dibujando tu fin de semana\u2026",
  "Your weekend as a picture: {games}.": "Tu fin de semana en una imagen: {games}.",
  "Share the picture": "Compartir la imagen",
  "The whole week as text": "Toda la semana en texto",
  /* ---------- Top scorers ---------- */
  "What to show": "Qu\xE9 mostrar",
  Scorers: "Goleadores",
  "This list is covered": "Esta lista est\xE1 oculta",
  "Goals and assists can give results away, and you have scores hidden.": "Los goles y las asistencias pueden delatar un resultado, y tienes los marcadores ocultos.",
  "You saved a {competition} game for later, and this list can give its result away.": "Guardaste un partido de {competition} para despu\xE9s, y esta lista puede delatar el resultado.",
  "Show the list": "Mostrar la lista",
  "Loading the players\u2026": "Cargando a los jugadores\u2026",
  "The list didn't load. Check your connection and try again.": "La lista no carg\xF3. Revisa tu conexi\xF3n e intenta de nuevo.",
  "There is no list for {competition}. Smaller competitions often have none.": "No hay lista de {competition}. Las competencias chicas muchas veces no tienen.",
  "{n} penalties": ["{n} de penal", "{n} de penal"],
  "Updated through the day.": "Se actualiza a lo largo del d\xEDa.",
  /* ---------- Who shows what ---------- */
  "Who shows what": "Qui\xE9n transmite qu\xE9",
  "Every league, in three countries": "Todas las ligas, en tres pa\xEDses",
  "Where each competition is shown this season. Tap a service to see its games this week.": "D\xF3nde se transmite cada competencia esta temporada. Toca un servicio para ver sus partidos de la semana.",
  "Where each competition is shown this season.": "D\xF3nde se transmite cada competencia esta temporada.",
  "Search a competition or an app": "Busca una competencia o una app",
  "{clubs} at home": "{clubs}, de local",
  "Every other club at home": "Los dem\xE1s clubes, de local",
  "Depends on the game. Each one names its channel.": "Depende del partido. Cada uno dice su canal.",
  "game by game": "partido a partido",
  "Some games:": "Algunos partidos:",
  "Nothing here matches \u201C{words}\u201D.": "Aqu\xED nada coincide con \u201C{words}\u201D.",
  "Last checked on {day}. Rights change hands, and a competition nobody could be named for is left out.": "\xDAltima revisi\xF3n: {day}. Los derechos cambian de manos, y si no sabemos qui\xE9n transmite una competencia, no aparece.",
  "USA friendlies at home": "Amistosos de Estados Unidos, de local",
  "Mexico's friendlies": "Amistosos de M\xE9xico",
  "Canada friendlies at home": "Amistosos de Canad\xE1, de local",
  "On other services": "En otros servicios",
  "{service} has {n}": "{service} tiene {n}",
  "Channels come from each game's own listing, or from the competition's usual home when there is none yet. They can change, so check before kickoff.": "Los canales vienen de la gu\xEDa de cada partido o, si todav\xEDa no hay, de donde se transmite normalmente esa competencia. Pueden cambiar: revisa antes de que empiece.",
  "Shown by who has each competition in {place}. Channels can change, so check before kickoff.": "Se muestran seg\xFAn qui\xE9n tiene cada competencia en {place}. Los canales pueden cambiar: revisa antes de que empiece.",
  /* ---------- My apps ---------- */
  "Add what you already pay for. Every game then says whether it is in your apps, free, or needs something else. This only labels games: we can't check your accounts, and the list never leaves this phone.": "Agrega lo que ya pagas. As\xED cada partido dice si est\xE1 en tus apps, si es gratis o si necesitas algo m\xE1s. Solo sirve para marcar los partidos: no podemos revisar tus cuentas, y la lista nunca sale de este tel\xE9fono.",
  "Where you watch": "D\xF3nde ves los partidos",
  "{country} is new here. The app knows who shows each competition, and the channel of each game in {competitions} once it is announced.": "{country} es nuevo aqu\xED. La app sabe qui\xE9n transmite cada competencia, y el canal de cada partido de {competitions} en cuanto se anuncia.",
  "Streaming apps": "Apps de streaming",
  "TV packages": "Paquetes de TV",
  "One package covers every channel it carries, so a game on {channels} shows as yours. Packages change their channels now and then, so check yours if a game looks wrong.": "Un paquete cubre todos los canales que trae, as\xED que un partido en {channels} aparece como tuyo. Los paquetes cambian sus canales de vez en cuando: revisa el tuyo si algo no cuadra.",
  "Free, no subscription needed": "Gratis, sin suscripci\xF3n",
  "Single TV channels": "Canales de TV sueltos",
  "{n} added": "{n} agregados",
  "For an antenna, or a channel you get some other way": "Si tienes antena, o un canal que te llega de otra forma",
  "Each game shows its own channel once one is announced.": "Cada partido muestra su canal en cuanto lo anuncian.",
  "Until then you see where that competition is usually shown in {place} in the {season} season, last checked on {day}.": "Mientras tanto ves d\xF3nde se transmite normalmente esa competencia en {place} en la temporada {season}, seg\xFAn lo revisado el {day}.",
  "Each game shows where that competition is usually shown in {place} in the {season} season, last checked on {day}.": "Cada partido muestra d\xF3nde se transmite normalmente esa competencia en {place} en la temporada {season}, seg\xFAn lo revisado el {day}.",
  /* ---------- Sharing ---------- */
  "Share this game": "Compartir este partido",
  "Sends a card with kickoff, where to watch and your call to any chat. The link shows the game in your friend's time zone, no app needed.": "Manda a cualquier chat una tarjeta con la hora, d\xF3nde ver y tu pron\xF3stico. El enlace muestra el partido en la hora de tu amigo, sin instalar nada.",
  "Add my call": "Agregar mi pron\xF3stico",
  "Your score prediction, kept on this phone.": "El marcador que crees que habr\xE1. Se queda en este tel\xE9fono.",
  "Your call was {score}.": "Tu pron\xF3stico fue {score}.",
  "My call": "Mi pron\xF3stico",
  "My call: {score}": "Mi pron\xF3stico: {score}",
  "Lock it": "Guardar",
  Update: "Cambiar",
  "Locked: {score}.": "Guardado: {score}.",
  "{team}: one goal less": "{team}: un gol menos",
  "{team}: one goal more": "{team}: un gol m\xE1s",
  "Preview of the card you will share": "As\xED se ver\xE1 la tarjeta que vas a compartir",
  "Preparing\u2026": "Preparando\u2026",
  "Copied. Paste it into any chat.": "Copiado. P\xE9galo en cualquier chat.",
  "Sharing was cancelled.": "No se comparti\xF3.",
  "See it in your own time zone: {link}": "M\xEDralo en tu hora local: {link}",
  "Shows in your time zone at the link": "En el enlace lo ves en tu hora",
  "Your games as plain text, ready for a message or an email. Times are in your time zone.": "Tus partidos en texto, listos para un mensaje o un correo, con los horarios en tu hora local.",
  "Say which games are in my apps": "Decir qu\xE9 partidos est\xE1n en mis apps",
  "Turn off when your friend has different apps.": "Ap\xE1galo si tu amigo tiene otras apps.",
  "Copy text": "Copiar texto",
  Copied: "Copiado",
  "Not copied. Select the text": "No se copi\xF3. Selecciona el texto",
  "This week's games": "Los partidos de la semana",
  "Your week as text": "Tu semana en texto",
  "Loading your week\u2026": "Cargando tu semana\u2026",
  "No scores are included, so nothing is given away.": "No lleva marcadores, as\xED que no le cuentas nada a nadie.",
  "My games this week, {range} (kickoffs in {zone})": "Mis partidos de la semana, {range} ({zone})",
  "None of my teams plays in the next seven days.": "Ninguno de mis equipos juega en los pr\xF3ximos siete d\xEDas.",
  "Watch: {channel}": "D\xF3nde ver: {channel}",
  "Channels can change, so check before kickoff.": "Los canales pueden cambiar: revisa antes de que empiece.",
  "Make your own list: {link}": "Haz tu propia lista: {link}",
  /* ---------- Calendar ---------- */
  "Your games in your calendar": "Tus partidos en tu calendario",
  "Add it once and it keeps itself up to date": "Lo agregas una vez y se actualiza solo",
  "Pick your clubs, countries or whole competitions first. Their games are what goes in.": "Primero elige tus clubes, selecciones o competencias completas. Sus partidos son los que entran.",
  "Add it once. Every game of the {things} you follow shows up for the rest of the season, with where to watch. When a kickoff moves or a channel is announced, your calendar changes by itself.": "Agr\xE9galo una vez. Todos los partidos de lo que sigues ({things}) aparecen por el resto de la temporada, con d\xF3nde verlos. Si un partido cambia de hora o se anuncia su canal, tu calendario se corrige solo.",
  "Add to {calendar}": "Agregar a {calendar}",
  "Apple Calendar": "Calendario de Apple",
  "Google Calendar": "Google Calendar",
  "Copy the address (Outlook and others)": "Copiar la direcci\xF3n (Outlook y otros)",
  "Copied. In your calendar, look for \u201Cadd by URL\u201D or \u201Csubscribe from web\u201D, and paste it there.": "Copiada. En tu calendario busca \u201Cagregar desde URL\u201D o \u201Csuscribirse desde la web\u201D y p\xE9gala ah\xED.",
  "Copying did not work. Press and hold the address below to select it.": "No se pudo copiar. Mant\xE9n presionada la direcci\xF3n de abajo para seleccionarla.",
  "Calendar address": "Direcci\xF3n del calendario",
  "You changed who you follow or where you watch": "Cambiaste a qui\xE9n sigues o d\xF3nde ves los partidos",
  "The calendar you added still has the old list. Add it again here, then delete the old \u201CPitchside\u201D calendar.": "El calendario que agregaste todav\xEDa tiene la lista anterior. Agr\xE9galo aqu\xED de nuevo y luego borra el calendario \u201CPitchside\u201D viejo.",
  "One calendar holds {max} teams and competitions, so {n} of yours are not in it.": "En un calendario caben {max} equipos y competencias, as\xED que {n} de los tuyos se quedaron fuera.",
  "Good to know": "Para tener en cuenta",
  "Your calendar app decides how often it looks for changes: an iPhone a few times a day, Google about once a day.": "Tu app de calendario decide cada cu\xE1nto busca cambios: el iPhone, varias veces al d\xEDa; Google, m\xE1s o menos una vez al d\xEDa.",
  "Scores are never included, and games do not mark you as busy.": "Nunca lleva marcadores, y los partidos no te marcan como ocupado.",
  "The address holds the teams and competitions you follow and your country. It has no name in it and nothing about the apps you pay for.": "La direcci\xF3n lleva los equipos y competencias que sigues y tu pa\xEDs. No lleva tu nombre ni nada sobre las apps que pagas.",
  "Just this week, once": "Solo esta semana, una vez",
  "A file with the games still to come this week. It does not update itself.": "Un archivo con los partidos que faltan esta semana. Este no se actualiza solo.",
  "Download {games}": "Descargar {games}",
  "No games left this week": "Ya no quedan partidos esta semana",
  "This calendar follows kickoff and channel changes by itself.": "Este calendario sigue solo los cambios de hora y de canal.",
  "Channels and kickoffs can change. Check before the game.": "Los canales y los horarios pueden cambiar. Revisa antes del partido.",
  "time to be confirmed": "hora por confirmar",
  /* ---------- Games that overlap ---------- */
  Overlaps: "Partidos a la vez",
  "Games that overlap": "Partidos a la vez",
  "Games you follow that are on at the same time. We suggest one to watch live and the rest to catch up on.": "Partidos que sigues y se juegan al mismo tiempo. Te sugerimos uno para ver en vivo y los dem\xE1s para despu\xE9s.",
  "Nothing overlaps this week": "Esta semana no hay partidos a la vez",
  "When two of your games are on at the same time, they show up here.": "Cuando dos de tus partidos se jueguen al mismo tiempo, aparecer\xE1n aqu\xED.",
  "{n} games at once": "{n} partidos a la vez",
  "Watch live": "Ver en vivo",
  "And {n} more, all on My Week.": "Y {n} m\xE1s, todos en Mi semana.",
  "Two of your teams": "Dos de tus equipos",
  "Starts first": "Empieza primero",
  /* ---------- Welcome ---------- */
  "Step {n} of 2": "Paso {n} de 2",
  "Pick any clubs, countries and competitions, as many as you like. You get every game they play, in your time zone, and where to watch it.": "Elige los clubes, selecciones y competencias que quieras, sin l\xEDmite. Tendr\xE1s todos sus partidos, en tu hora y con d\xF3nde verlos.",
  "Pick at least one": "Elige al menos uno",
  "Continue ({n} picked)": "Continuar ({n})",
  "Which apps do you pay for?": "\xBFQu\xE9 apps pagas?",
  "Where do you watch?": "\xBFD\xF3nde ves los partidos?",
  "Tap what you already have, including any TV package. Every game then says whether it is in your apps, free, or needs something else. This never leaves your phone.": "Toca lo que ya tienes, incluido cualquier paquete de TV. As\xED cada partido dice si est\xE1 en tus apps, si es gratis o si necesitas algo m\xE1s. Esto nunca sale de tu tel\xE9fono.",
  "Skip for now": "Omitir por ahora",
  "Build my week": "Armar mi semana",
  "Back to teams": "Volver a los equipos",
  /* ---------- The widget on the Home Screen ---------- */
  "Your next games": "Tus pr\xF3ximos partidos",
  "Channel not set yet": "Canal por definir",
  "No games in the next two weeks": "Sin partidos en las pr\xF3ximas dos semanas",
  "Pick your teams in Pitchside": "Elige tus equipos en Pitchside",
  /* ---------- Settings ---------- */
  Language: "Idioma",
  "The same as your phone, or the one you pick.": "El de tu tel\xE9fono, o el que elijas.",
  "Match phone": "Autom\xE1tico",
  Alerts: "Avisos",
  "Kickoff alerts": "Avisos de partidos",
  "{n} minutes before each of your games, with where to watch.": "{n} minutos antes de cada uno de tus partidos, con d\xF3nde verlo.",
  "If a kickoff moves while the app is closed, the alert moves with it and you are told.": "Si un partido cambia de hora con la app cerrada, el aviso cambia tambi\xE9n y te lo decimos.",
  "Open the app every few days so moved kickoffs are picked up.": "Abre la app cada pocos d\xEDas para que se entere de los cambios de hora.",
  "Kickoffs last checked {ago}.": "Horarios revisados {ago}.",
  "Notifications are off for Pitchside in your phone settings.": "Las notificaciones de Pitchside est\xE1n apagadas en la configuraci\xF3n de tu tel\xE9fono.",
  "Open settings": "Abrir Configuraci\xF3n",
  "Your phone asks you first. No question on the screen? Close Pitchside, open it again and tap once more.": "Tu tel\xE9fono te pregunta primero. \xBFNo ves la pregunta? Cierra Pitchside, vuelve a abrir la app y toca otra vez.",
  Viewing: "Preferencias",
  "Channels are different in each country. Pick yours, then check your apps.": "Los canales son distintos en cada pa\xEDs. Elige el tuyo y luego revisa tus apps.",
  "United States": "Estados Unidos",
  "United States|button": "EE. UU.",
  Canada: "Canad\xE1",
  Mexico: "M\xE9xico",
  "the U.S.": "Estados Unidos",
  "Time zone": "Zona horaria",
  "Kickoffs follow your phone, wherever you are. Pick a place to see every game in its time instead.": "Los horarios siguen la hora de tu tel\xE9fono, est\xE9s donde est\xE9s. Si prefieres otra, elige un lugar y ver\xE1s todo en su hora.",
  "Match phone ({city})": "La de tu tel\xE9fono ({city})",
  "It is {weekday} {time} in {city}.": "Hora en {city}: {weekday} {time}.",
  Appearance: "Apariencia",
  "Light, dark for night games, or the same as your phone.": "Clara, oscura para los partidos de noche, o igual que tu tel\xE9fono.",
  Light: "Clara",
  Dark: "Oscura",
  "Scores, tables and headlines stay covered until you ask to see them.": "Los marcadores, las tablas y los titulares quedan ocultos hasta que pidas verlos.",
  "Scores and tables stay covered until you ask to see them.": "Los marcadores y las tablas quedan ocultos hasta que pidas verlos.",
  Pictures: "Im\xE1genes",
  "Club crests, player photos and news pictures. Off shows text badges only.": "Escudos, fotos de jugadores e im\xE1genes de noticias. Si las apagas, solo ves letras.",
  "Club crests. Off shows text badges only.": "Escudos de los clubes. Si los apagas, solo ves letras.",
  "Your teams and apps": "Tus equipos y tus apps",
  "Move to another phone": "Pasar a otro tel\xE9fono",
  "No account needed. Copy this code, open Pitchside on the other phone, and paste it there under this same heading.": "No necesitas cuenta. Copia este c\xF3digo, abre Pitchside en el otro tel\xE9fono y p\xE9galo ah\xED, en esta misma secci\xF3n.",
  "Copy my code": "Copiar mi c\xF3digo",
  "Paste a code here": "Pega un c\xF3digo aqu\xED",
  Restore: "Recuperar",
  "Copied: {things}. Paste it into Settings on your other phone.": "Copiado: {things}. P\xE9galo en Configuraci\xF3n en tu otro tel\xE9fono.",
  "Copying did not work. Press and hold the code to select it.": "No se pudo copiar. Mant\xE9n presionado el c\xF3digo para seleccionarlo.",
  "That code did not work. Check that all of it was copied.": "Ese c\xF3digo no funcion\xF3. Revisa que se haya copiado completo.",
  "Done. This phone now has {things}.": "Listo. Este tel\xE9fono ya tiene {things}.",
  "Your privacy": "Tu privacidad",
  "There is no account. Your teams, players, apps and settings are saved on this phone.": "No hay cuenta. Tus equipos, jugadores, apps y ajustes se guardan en este tel\xE9fono.",
  "To fetch your games, the app sends our server the teams, players and competitions you follow, never your name. The list of apps you pay for never leaves this phone. If you add the calendar, your calendar app asks our server for the same teams and competitions.": "Para traer tus partidos, la app le manda a nuestro servidor los equipos, jugadores y competencias que sigues, nunca tu nombre. La lista de apps que pagas nunca sale de este tel\xE9fono. Si agregas el calendario, tu app de calendario le pide a nuestro servidor esos mismos equipos y competencias.",
  "Pictures load straight from API-Football and the news sites, so those sites can see that a phone asked for one. Turn Pictures off above to stop that.": "Las im\xE1genes se cargan directo de API-Football y de los sitios de noticias, as\xED que esos sitios pueden ver que un tel\xE9fono pidi\xF3 una. Para evitarlo, apaga Im\xE1genes aqu\xED arriba.",
  "Pictures load straight from API-Football, so it can see that a phone asked for one. Turn Pictures off above to stop that.": "Las im\xE1genes se cargan directo de API-Football, as\xED que puede ver que un tel\xE9fono pidi\xF3 una. Para evitarlo, apaga Im\xE1genes aqu\xED arriba.",
  About: "Acerca de",
  "Every game your teams play this week, in your time zone, and where to watch it in the U.S., Canada and Mexico.": "Todos los partidos de tus equipos esta semana, en tu hora, y d\xF3nde verlos en Estados Unidos, Canad\xE1 y M\xE9xico.",
  "Schedules, scores, lineups and tables come from API-Football.": "Los calendarios, marcadores, alineaciones y tablas vienen de API-Football.",
  "Pitchside shows no video itself. Buttons open the app or channel. It is not connected with any league, club or broadcaster. Club crests and player pictures belong to their owners and are shown only to tell teams and players apart.": "Pitchside no transmite video. Los botones abren la app o el canal. No tiene relaci\xF3n con ninguna liga, club ni televisora. Los escudos y las fotos de jugadores son de sus due\xF1os y se muestran solo para distinguir a equipos y jugadores.",
  Feedback: "Comentarios",
  "Send feedback": "Enviar comentarios",
  "What I was doing:": "Qu\xE9 estaba haciendo:",
  "What I expected:": "Qu\xE9 esperaba:",
  "What happened:": "Qu\xE9 pas\xF3:",
  "Start over": "Empezar de cero",
  "Erase my data on this phone": "Borrar mis datos de este tel\xE9fono",
  "This removes your teams, players, apps and saved games from this phone. It cannot be undone.": "Esto quita de este tel\xE9fono tus equipos, jugadores, apps y partidos guardados. No se puede deshacer.",
  "Yes, erase everything": "S\xED, borrar todo",
  "Keep it": "No borrar",
  /* ---------- Alerts on the phone ---------- */
  "{home} vs {away} in {minutes} min": "{home} vs {away} en {minutes} min",
  "Check where to watch": "Revisa d\xF3nde verlo",
  "Kickoff moved": "Cambio de hora",
  "{matchup} is now {now}. It was {was}.": "{matchup}: nueva hora, {now} (antes {was}).",
  "15 minutes before your teams play": "15 minutos antes de que jueguen tus equipos",
  "Goal for {team}": "\xA1Gol de {team}!",
  "Own goal by {player}, {minute}": "Autogol de {player}, {minute}",
  "{player}, {minute}, from the penalty spot": "{player}, {minute}, de penal",
  "No goal": "Gol anulado",
  "The goal for {team} does not count. {score}.": "No cuenta el gol de {team}. {score}.",
  "Red card for {team}": "Roja para {team}",
  "Half-time": "Medio tiempo",
  "After extra time.": "En tiempo extra.",
  "Penalties: {n}\u2013{m} to {team}.": "Penales: {n}\u2013{m} para {team}.",
  "Lineups are out": "Ya hay alineaciones",
  "Kickoff in {n} minutes.": ["Empieza en {n} minuto.", "Empieza en {n} minutos."],
  "The moment it counts, with the scorer and the app the game is on.": "En el momento en que cuenta, con el goleador y la app donde va el partido.",
  "Who has to go, and the score.": "Qui\xE9n se va y c\xF3mo va el marcador.",
  "Half-time and full time": "Medio tiempo y final",
  "The score at the break and at the end.": "El marcador en el descanso y al final.",
  "When both teams are named, about an hour before kickoff.": "Cuando salen las dos alineaciones, como una hora antes del partido.",
  "While your teams play. Games you saved for later stay quiet.": "Mientras juegan tus equipos. De los partidos que guardaste no se dice nada.",
  "You hide scores, so only the lineups ring.": "Tienes los marcadores ocultos, as\xED que solo suenan las alineaciones.",
  "For these, our server keeps the address Apple gave this phone and the teams you follow, and nothing else. Switch them all off and it forgets both.": "Para esto, nuestro servidor guarda la direcci\xF3n que Apple le dio a este tel\xE9fono y los equipos que sigues, y nada m\xE1s. Si las apagas todas, borra las dos cosas.",
  "Show the score on your lock screen": "Ver el marcador en la pantalla de bloqueo",
  "On your lock screen. Tap to take it off": "Est\xE1 en tu pantalla de bloqueo. Toca para quitarlo",
  "Your iPhone does not let Pitchside show it. Look in Settings, Pitchside, Live Activities.": "Tu iPhone no deja que Pitchside lo muestre. Mira en Configuraci\xF3n, Pitchside, Actividades en vivo.",
  "May be out of date": "Puede no estar al d\xEDa",
  Break: "Descanso",
  Penalties: "Penales",
  Stopped: "Detenido",
  /* ---------- Services: names ---------- */
  "Cable or satellite TV": "TV por cable o sat\xE9lite",
  Cable: "Cable",
  "DAZN+ (with Fubo Sports)": "DAZN+ (con Fubo Sports)",
  "Sky Sports (Sky or izzi)": "Sky Sports (Sky o izzi)",
  "Pay TV (izzi, Totalplay, Megacable\u2026)": "TV de paga (izzi, Totalplay, Megacable\u2026)",
  "Pay TV": "TV de paga",
  /* ---------- The evening before an early game ---------- */
  "Early games": "Partidos tempraneros",
  "A note at 8 in the evening when one of your games starts before 11 the next morning.": "Un aviso a las 8 de la noche cuando uno de tus partidos empieza antes de las 11 de la ma\xF1ana siguiente.",
  "Early game tomorrow": "Ma\xF1ana hay partido temprano",
  "Early games tomorrow": "Ma\xF1ana hay partidos temprano",
  "{time}: {matchup}. {where}.": "{time}: {matchup}. {where}.",
  "Say \u201CWhat soccer is on tonight with Pitchside?\u201D and Siri reads out your games, their time and the app.": "Di \u201C\xBFQu\xE9 f\xFAtbol hay esta noche con Pitchside?\u201D y Siri te lee tus partidos, a qu\xE9 hora son y en qu\xE9 app.",
  "Plus {n} more that morning.": "Y {n} m\xE1s esa ma\xF1ana.",
  /* ---------- Women's World Cup ---------- */
  "Women's World Cup 2027": "Mundial Femenil 2027",
  "Groups, bracket and every kickoff in your time": "Grupos, llaves y todos los horarios en tu hora",
  "Brazil, June 24 to July 25. Kickoffs in {zone}.": "Brasil, del 24 de junio al 25 de julio. Horarios en {zone}.",
  "days to go until {game}": ["d\xEDa para {game}", "d\xEDas para {game}"],
  "It is on now.": "Ya se est\xE1 jugando.",
  "In {place}, every game is on {service}.": "En {place}, todos los partidos van por {service}.",
  "In {place}, nobody has been named to show it yet.": "En {place} todav\xEDa no se sabe qui\xE9n lo transmite.",
  "Follow every game": "Seguir todos los partidos",
  "You follow all of it": "Lo sigues completo",
  "All 32 teams": "Las 32 selecciones",
  "And after the groups": "Y despu\xE9s de los grupos",
  "First in the group": "Si queda primera",
  "Second in the group": "Si queda segunda",
  "Against the first in Group {group}.": "Contra la primera del Grupo {group}.",
  "Against the second in Group {group}.": "Contra la segunda del Grupo {group}.",
  Groups: "Grupos",
  Schedule: "Calendario",
  Bracket: "Llaves",
  "Group {group}": "Grupo {group}",
  "First in Group {group}": "1.\xAA del Grupo {group}",
  "Second in Group {group}": "2.\xAA del Grupo {group}",
  "Winner of game {n}": "Ganadora del {n}",
  "Loser of game {n}": "Perdedora del {n}",
  "Game {n}": "Partido {n}",
  Semifinal: "Semifinal",
  "Third place": "Tercer lugar",
  "Final|round": "Final",
  "First half of the bracket": "Primera mitad de las llaves",
  "Second half of the bracket": "Segunda mitad de las llaves",
  "Hours and cities from the schedule FIFA confirmed on December 11, 2026. Three places are decided in the play-offs of February 2027.": "Horarios y ciudades del calendario que la FIFA confirm\xF3 el 11 de diciembre de 2026. Tres lugares se deciden en el repechaje de febrero de 2027.",
  /* ---------- I have two hours ---------- */
  "I have one hour": "Tengo una hora",
  "I have two hours": "Tengo dos horas",
  "I have three hours": "Tengo tres horas",
  "1 hour": "1 hora",
  "2 hours": "2 horas",
  "3 hours": "3 horas",
  "The best game for the time you have": "El mejor partido para el tiempo que tienes",
  "The best game for the time you have, on what you already pay for. Your teams come first.": "El mejor partido para el tiempo que tienes, en lo que ya pagas. Tus equipos van primero.",
  "How long you have": "Cu\xE1nto tiempo tienes",
  Starting: "A partir de",
  Now: "Ahora",
  "The whole game fits. It ends about {time}.": "Cabe el partido completo. Termina cerca de las {time}.",
  "Already on.": "Ya empez\xF3.",
  "It starts before you are free.": "Empieza antes de que est\xE9s libre.",
  "You would come in at about minute {n}.": "Entrar\xEDas cerca del minuto {n}.",
  "You would see the second half.": "Ver\xEDas el segundo tiempo.",
  "You would see the first half.": "Ver\xEDas el primer tiempo.",
  "You would see it until about minute {n}.": "Lo ver\xEDas m\xE1s o menos hasta el minuto {n}.",
  "You saved this one. Start it now and it ends about {time}.": "Este lo guardaste. Si lo empiezas ahora, termina cerca de las {time}.",
  "You saved this one. Start it then and it ends about {time}.": "Este lo guardaste. Si lo empiezas a esa hora, termina cerca de las {time}.",
  "You saved this one.": "Este lo guardaste.",
  "Your team": "Tu equipo",
  "The best-known sides": "Los equipos m\xE1s conocidos",
  "Nothing fits": "Nada cabe en ese tiempo",
  "The next game on what you have is {game}, {when}.": "El pr\xF3ximo partido en lo que tienes es {game}, {when}.",
  "There is no game on what you have in that time. Save games for later, and they will show up here.": "No hay partidos en lo que tienes en ese tiempo. Guarda partidos para despu\xE9s y aparecer\xE1n aqu\xED.",
  "Watch this": "Mira este",
  "Or one of these": "O uno de estos",
  "Every game on your apps": "Todos los partidos en tus apps",
  "{game} ends about {time}. Start the next one then, from the beginning, where your app keeps the whole game.": "{game} termina cerca de las {time}. Empieza entonces el siguiente desde el principio, si tu app guarda el partido completo.",
  "Save it for later, score hidden": "Guardarlo para despu\xE9s, con el marcador oculto",
  "Save the {n} for later, scores hidden": "Guardar los {n} para despu\xE9s, con los marcadores ocultos",
  "Saved for later. Its score stays hidden until you have watched it.": "Guardado para despu\xE9s. Su marcador sigue oculto hasta que lo veas.",
  "Saved for later. Their scores stay hidden until you have watched them.": "Guardados para despu\xE9s. Sus marcadores siguen ocultos hasta que los veas.",
  /* ---------- Why a game matters ---------- */
  "First against second, level on points.": "Primero contra segundo, empatados en puntos.",
  "First against second, one point apart.": "Primero contra segundo, con un punto de diferencia.",
  "First against second, {n} points apart.": "Primero contra segundo, con {n} puntos de diferencia.",
  "As it stands, a win takes {team} to the top of the table.": "Tal como va la tabla, si gana, {team} queda l\xEDder.",
  "As it stands, a win brings {team} level with {leader} at the top.": "Tal como va la tabla, si gana, {team} alcanza a {leader} en la cima.",
  "As it stands, a win puts {team} {n} points clear at the top.": "Tal como va la tabla, si gana, {team} queda l\xEDder con {n} puntos de ventaja.",
  "As it stands, a win lifts {team} out of the relegation places.": "Tal como va la tabla, si gana, {team} sale de los puestos de descenso.",
  "As it stands, a win takes {team} into the promotion places.": "Tal como va la tabla, si gana, {team} entra en puestos de ascenso.",
  "As it stands, a win takes {team} into the places for the {competition}.": "Tal como va la tabla, si gana, {team} entra en los puestos de {competition}.",
  "{team} have won their last five league games.": "{team} gan\xF3 sus \xFAltimos cinco partidos de liga.",
  "{team} are without a win in their last five league games.": "{team} no ha ganado en sus \xFAltimos cinco partidos de liga.",
  "{first} against {second}, level on points.": "{first} contra {second}, empatados en puntos.",
  "{first} against {second}, one point apart.": "{first} contra {second}, con un punto de diferencia.",
  "{first} against {second}, {n} points apart.": "{first} contra {second}, con {n} puntos de diferencia.",
  "{team} are {place}, {other} {second}.": "{team} va {place} y {other} va {second}.",
  "The final. The winner takes the trophy.": "La final. El que gana se lleva el trofeo.",
  "The game for third place.": "El partido por el tercer lugar.",
  "A place in the final is at stake.": "Est\xE1 en juego el pase a la final.",
  "A place in the semifinals is at stake.": "Est\xE1 en juego el pase a semifinales.",
  "A place in the quarterfinals is at stake.": "Est\xE1 en juego el pase a cuartos de final.",
  "A place in the round of 16 is at stake.": "Est\xE1 en juego el pase a octavos de final.",
  "A place in the next round is at stake.": "Est\xE1 en juego el pase a la siguiente ronda.",
  "A London derby": "Un derbi de Londres",
  "The North London derby": "El derbi del norte de Londres",
  "The Merseyside derby": "El derbi de Merseyside",
  "The Manchester derby": "El derbi de M\xE1nchester",
  "The North West derby": "El derbi del noroeste de Inglaterra",
  "The Tyne-Wear derby": "El derbi de Tyne-Wear",
  "The M23 derby": "El derbi de la M23",
  "The West London derby": "El derbi del oeste de Londres",
  "El Cl\xE1sico": "El Cl\xE1sico",
  "The Madrid derby": "El derbi madrile\xF1o",
  "The Seville derby": "El derbi sevillano",
  "The Basque derby": "El derbi vasco",
  "The Barcelona derby": "El derbi barcelon\xE9s",
  "The Valencia derby": "El derbi valenciano",
  "The Galician derby": "El derbi gallego",
  "The Milan derby": "El derbi de Mil\xE1n",
  "The Rome derby": "El derbi de Roma",
  "The Turin derby": "El derbi de Tur\xEDn",
  "The Derby d'Italia": "El Derby d'Italia",
  "Der Klassiker": "El cl\xE1sico alem\xE1n",
  "The Ruhr derby": "El derbi del Ruhr",
  "The Rhine derby": "El derbi del Rin",
  "The northern derby": "El derbi del norte de Alemania",
  "Le Classique": "El cl\xE1sico franc\xE9s",
  "The Paris derby": "El derbi de Par\xEDs",
  "The Rh\xF4ne derby": "El derbi del R\xF3dano",
  "The C\xF4te d\u2019Azur derby": "El derbi de la Costa Azul",
  "O Cl\xE1ssico": "El cl\xE1sico portugu\xE9s",
  "The Lisbon derby": "El derbi de Lisboa",
  "De Klassieker": "El cl\xE1sico neerland\xE9s",
  "The Old Firm derby": "El derbi Old Firm",
  "The Edinburgh derby": "El derbi de Edimburgo",
  "The Intercontinental derby": "El derbi intercontinental",
  "An Istanbul derby": "Un derbi de Estambul",
  "The Cl\xE1sico Nacional": "El Cl\xE1sico Nacional",
  "The Cl\xE1sico Regio": "El Cl\xE1sico Regio",
  "The Cl\xE1sico Joven": "El Cl\xE1sico Joven",
  "The Cl\xE1sico Capitalino": "El Cl\xE1sico Capitalino",
  "The Cl\xE1sico Tapat\xEDo": "El Cl\xE1sico Tapat\xEDo",
  "El Tr\xE1fico": "El Tr\xE1fico",
  "The Hudson River derby": "El derbi del r\xEDo Hudson",
  "The Florida derby": "El derbi de Florida",
  "The Texas derby": "El derbi de Texas",
  "The California Cl\xE1sico": "El Cl\xE1sico de California",
  "The Hell Is Real derby": "El derbi Hell Is Real",
  "The Canadian Classique": "El cl\xE1sico canadiense",
  "A Cascadia derby": "Un derbi de Cascadia",
  "The Supercl\xE1sico": "El Supercl\xE1sico",
  "The Avellaneda derby": "El cl\xE1sico de Avellaneda",
  "The Fla-Flu": "El Fla-Flu",
  "The Derby Paulista": "El Derby Paulista",
  "The Grenal": "El Grenal",
  /* ---------- My soccer bill ---------- */
  "My soccer bill": "Mi gasto en f\xFAtbol",
  "What each app costs, and which you could pause": "Cu\xE1nto cuesta cada app y cu\xE1l podr\xEDas pausar",
  "What your apps have for you in the next {n} days, what each one costs, and which you could pause.": "Lo que tus apps tienen para ti en los pr\xF3ximos {n} d\xEDas, cu\xE1nto cuesta cada una y cu\xE1l podr\xEDas pausar.",
  "Pick your clubs, countries or whole competitions first. The bill is made from their games.": "Primero elige tus clubes, selecciones o competencias completas. La cuenta sale de sus partidos.",
  "Price varies": "El precio var\xEDa",
  "{plan}: {price} a month": "{plan}: {price} al mes",
  "{price} a month": "{price} al mes",
  "a month, for {n} services": ["al mes, por {n} servicio", "al mes, por {n} servicios"],
  "and {services}, whose price varies": "y {services}, con precio variable",
  "What you follow has {n} games in those days:": ["Lo que sigues tiene {n} partido en esos d\xEDas:", "Lo que sigues tiene {n} partidos en esos d\xEDas:"],
  "What you follow has no games in those days.": "Lo que sigues no tiene partidos en esos d\xEDas.",
  "{n} on what you have": "{n} en lo que ya tienes",
  "{n} free": "{n} gratis",
  "{n} need another app or channel": ["{n} necesita otra app o canal", "{n} necesitan otra app o canal"],
  "{n} not listed yet": "{n} sin canal anunciado",
  "Then this page says which of them you need next month.": "As\xED esta p\xE1gina te dice cu\xE1les necesitas el pr\xF3ximo mes.",
  "What you have": "Lo que tienes",
  "Worth keeping": "Vale la pena",
  "Not sure yet": "Por definirse",
  "Could pause": "Se puede pausar",
  "{n} games of yours, and nothing else you have shows them.": ["{n} partido tuyo, y nada m\xE1s de lo que tienes lo transmite.", "{n} partidos tuyos, y nada m\xE1s de lo que tienes los transmite."],
  "{games} of yours, {only} of them only here.": "{games} de lo que sigues, {only} solo aqu\xED.",
  "{n} more could land here once their channels are set.": ["{n} m\xE1s podr\xEDa caer aqu\xED cuando se defina su canal.", "{n} m\xE1s podr\xEDan caer aqu\xED cuando se definan sus canales."],
  "Nothing for certain yet.": "Nada seguro todav\xEDa.",
  "Its one game is on something else of yours too.": "Su \xFAnico partido tambi\xE9n est\xE1 en algo m\xE1s que ya tienes.",
  "Its {n} games are on something else of yours too.": "Sus {n} partidos tambi\xE9n est\xE1n en algo m\xE1s que ya tienes.",
  "Its one game is on something else of yours too, so next month you could do without it.": "Su \xFAnico partido tambi\xE9n est\xE1 en algo m\xE1s que ya tienes, as\xED que el pr\xF3ximo mes no te har\xEDa falta.",
  "Its {n} games are on something else of yours too, so next month you could do without it.": "Sus {n} partidos tambi\xE9n est\xE1n en algo m\xE1s que ya tienes, as\xED que el pr\xF3ximo mes no te har\xEDa falta.",
  "Nothing of yours until {day}. You could pause it until then.": "Nada de lo que sigues hasta el {day}. Podr\xEDas pausarlo hasta entonces.",
  "Nothing of yours in the schedule yet. You could pause it for now.": "Todav\xEDa no hay nada de lo que sigues en el calendario. Podr\xEDas pausarlo por ahora.",
  "See the game": "Ver el partido",
  "See the {n} games": "Ver los {n} partidos",
  "Nothing of yours next month, and the next {competition} season is not in the schedule yet. You could pause it until it starts.": "Nada de lo que sigues el pr\xF3ximo mes, y la nueva temporada de {competition} todav\xEDa no est\xE1 en el calendario. Podr\xEDas pausarlo hasta que empiece.",
  "Best value to add": "Lo que m\xE1s conviene agregar",
  "{n} more games": ["{n} partido m\xE1s", "{n} partidos m\xE1s"],
  "The cheapest way to have it all": "La forma m\xE1s barata de tenerlo todo",
  "{price} a month, for the one game that costs money.": "{price} al mes, por el \xFAnico partido que cuesta dinero.",
  "{price} a month, for all {n} games that cost money, whichever channel gets them.": "{price} al mes, por los {n} partidos que cuestan dinero, vayan en el canal que vayan.",
  "Left out: {n} games on {services}, whose price varies.": ["Queda fuera {n} partido en {services}, con precio variable.", "Quedan fuera {n} partidos en {services}, con precio variable."],
  "Prices are for the cheapest monthly plan with live soccer, as of {day}. Tax may be added. Check with the service before you change anything.": "Los precios son del plan mensual m\xE1s barato con f\xFAtbol en vivo, al {day}. Puede haber impuestos aparte. Revisa con el servicio antes de cambiar algo.",
  /* ---------- Where our data comes from ---------- */
  "Where our data comes from": "De d\xF3nde salen los datos",
  "The weekly test of our channels": "La prueba semanal de los canales",
  "{right} of {asked}": "{right} de {asked}",
  "channels right in the last test, {day}": "canales correctos en la \xFAltima prueba, {day}",
  "Every week we ask the app where the games ahead are on, and compare its answers with what {broadcasters} publish themselves.": "Cada semana le preguntamos a la app d\xF3nde se ven los partidos que vienen y comparamos sus respuestas con lo que publican {broadcasters}.",
  "{competition} in {place}": "{competition} en {place}",
  "Channels": "Canales",
  "The channels ESPN lists for each game, NBC Sports' own schedule for the Premier League, beIN SPORTS' own TV guide, and what Telemundo and TelevisaUnivision announce.": "Los canales que ESPN publica para cada partido, el calendario de NBC Sports para la Premier League, la gu\xEDa de TV de beIN SPORTS, y lo que anuncian Telemundo y TelevisaUnivision.",
  "TSN's own schedules, and what the other broadcasters announce.": "Los calendarios de TSN, y lo que anuncian las dem\xE1s televisoras.",
  "What the clubs and broadcasters announce. Each Liga MX club sells its own home games.": "Lo que anuncian los clubes y las televisoras. Cada club de la Liga MX vende por su cuenta sus partidos en casa.",
  "Who has each competition we read ourselves, last on {day}.": "Qui\xE9n tiene cada competencia lo revisamos nosotros, la \xFAltima vez el {day}.",
  "Games, scores and tables": "Partidos, marcadores y tablas",
  "Kickoffs, scores, lineups, statistics, injuries, tables and top scorers come from API-Football. A game that moves is moved here within minutes of their list.": "Los horarios, marcadores, alineaciones, estad\xEDsticas, lesionados, tablas y goleadores vienen de API-Football. Si un partido cambia de hora, aqu\xED cambia minutos despu\xE9s que en su lista.",
  "News and players": "Noticias y jugadores",
  "Headlines come from BBC Sport and Sky Sports, in Spanish from AS and ESPN Deportes, and in French from La Presse, RDS and RMC Sport. Tap one to read the story on their own site.": "Los titulares vienen de AS y ESPN Deportes; en ingl\xE9s, de BBC Sport y Sky Sports; en franc\xE9s, de La Presse, RDS y RMC Sport. Toca uno para leer la nota en su propio sitio.",
  "Career totals come from Wikipedia, whose readers keep them up to date.": "Los totales de carrera vienen de Wikipedia, donde los propios lectores los actualizan.",
  "Crests, pictures and letters": "Escudos, fotos y letras",
  "Club crests and player pictures belong to their owners and are shown only to tell teams and players apart. Pitchside is not connected with any league, club or broadcaster.": "Los escudos y las fotos de jugadores son de sus due\xF1os y se muestran solo para distinguir equipos y jugadores. Pitchside no tiene relaci\xF3n con ninguna liga, club ni televisora.",
  "Names and letters": "Nombres y letras",
  "Club names and crests belong to their owners and are shown only to tell teams apart. Pitchside is not connected with any league, club or broadcaster.": "Los nombres y los escudos de los clubes son de sus due\xF1os y se muestran solo para distinguir equipos. Pitchside no tiene relaci\xF3n con ninguna liga, club ni televisora.",
  "Club names belong to their owners and are used only to tell teams apart. Pitchside is not connected with any league, club or broadcaster.": "Los nombres de los clubes son de sus due\xF1os y se usan solo para distinguir equipos. Pitchside no tiene relaci\xF3n con ninguna liga, club ni televisora.",
  "The letters are Barlow Condensed and IBM Plex, both under the SIL Open Font License.": "Las letras son Barlow Condensed e IBM Plex, las dos con la licencia SIL Open Font.",
  /* ---------- The version for the stores, shown on the website ---------- */
  Preview: "Vista previa",
  "Store version: without News and player photos.": "Versi\xF3n para las tiendas: sin Noticias ni fotos de jugadores.",
  "Store version: without News, player photos and club crests.": "Versi\xF3n para las tiendas: sin Noticias, fotos de jugadores ni escudos.",
  "Back to the full app": "Volver a la app completa",
  /* ---------- Pages for search engines (src/server/guide.ts). In Spanish the clocks are Mexico City's and New York's ---------- */
  "Eastern: New York, Toronto": "Este: Nueva York, Miami",
  "Pacific: Los Angeles, Vancouver": "Pac\xEDfico: Los \xC1ngeles, Tijuana",
  "Atlantic: Halifax, Moncton": "Atl\xE1ntico: Halifax, Moncton",
  "Central: Chicago, Winnipeg": "Centro de EE. UU.: Chicago, Houston",
  "Mountain: Denver, Calgary": "Monta\xF1a: Denver",
  "Mexico City": "Ciudad de M\xE9xico",
  "Soccer on TV today": "F\xFAtbol en TV hoy",
  "Soccer on TV today, {day}": "F\xFAtbol en TV hoy, {day}",
  "Soccer on TV, {day}": "F\xFAtbol en TV, {day}",
  "{games} on {day}, each with its kickoff and its channel in the U.S., Canada and Mexico: {some}.": "{games} el {day}, cada uno con su hora y su canal en M\xE9xico, Estados Unidos y Canad\xE1: {some}.",
  "{games} on {day}, each with its channel in the U.S., Canada and Mexico.": "{games} el {day}, cada uno con su canal en M\xE9xico, Estados Unidos y Canad\xE1.",
  "No games on {day} in the competitions Pitchside follows.": "Sin partidos el {day} en las competencias que cubre Pitchside.",
  Days: "D\xEDas",
  "See only your teams, on your clock": "Ver solo tus equipos, a tu hora",
  "A subscription service.": "Es un servicio de suscripci\xF3n.",
  "Also inside {list}.": "Tambi\xE9n viene en {list}.",
  "One of these. The broadcaster has not said which yet.": "En uno de estos. La televisora todav\xEDa no dice en cu\xE1l.",
  "In {place} it is on {channels}.": "En {place} va por {channels}.",
  "In {place}: {channels}.": "En {place}: {channels}.",
  "No channel has been named in {place} yet.": "En {place} todav\xEDa no se anuncia el canal.",
  "Round {n}": "Jornada {n}",
  "{matchup} was due on {day}: {status}.": "{matchup} estaba previsto para el {day}: {status}.",
  "{matchup} was played on {day}. Pitchside has the lineups, the goals and the table.": "{matchup} se jug\xF3 el {day}. En Pitchside est\xE1n las alineaciones, los goles y la tabla.",
  "{matchup} is planned for {day}. The time is not set yet.": "{matchup} est\xE1 previsto para el {day}. Todav\xEDa no tiene hora.",
  "{matchup} kicks off on {day} at {time} Eastern ({other} Pacific).": "{matchup} se juega el {day} a las {time}, hora del centro de M\xE9xico ({other} en el este de Estados Unidos).",
  "{time} Eastern \xB7 {other} Pacific": "{time} centro de M\xE9xico \xB7 {other} este de EE. UU.",
  "Where you are": "D\xF3nde est\xE1s",
  "Prices are for the cheapest monthly plan with live soccer, as of {day}. Tax may be added.": "Los precios son del plan mensual m\xE1s barato con f\xFAtbol en vivo, al {day}. Puede haber impuestos aparte.",
  "Kickoff time": "A qu\xE9 hora es",
  "Your clock": "Tu hora",
  "Open this game in Pitchside": "Abrir este partido en Pitchside",
  "Pitchside shows every game of your teams, on your clock, and which of your apps has it.": "Pitchside te muestra todos los partidos de tus equipos, a tu hora, y en cu\xE1l de tus apps va cada uno.",
  "More games that day": "M\xE1s partidos ese d\xEDa",
  "{matchup}: TV channel and time, {day}": "{matchup}: a qu\xE9 hora es y d\xF3nde verlo, {day}",
  "This game is not in our schedule": "Este partido no est\xE1 en nuestro calendario",
  "It may have been called off, or the address may have a mistake.": "Puede que se haya cancelado o que la direcci\xF3n tenga un error.",
  "Pitchside never shows the games itself and is not connected with any league, club or broadcaster.": "Pitchside no transmite partidos y no tiene relaci\xF3n con ninguna liga, club ni televisora.",
  /* ---------- Services: the U.S. ---------- */
  "About half of Premier League games live, plus every game shown on NBC, but not those on USA Network. In Spanish: every Serie A and Bundesliga game, and Chivas, Tigres and Ju\xE1rez at home.": "Cerca de la mitad de los partidos de la Premier League en vivo, m\xE1s todos los de NBC, pero no los de USA Network. En espa\xF1ol: todos los de la Serie A y la Bundesliga, y los de Chivas, Tigres y Ju\xE1rez en casa.",
  "Champions League, Europa League, Serie A, the Carabao Cup, England's Women's Super League and the Concacaf Champions Cup.": "Champions League, Europa League, Serie A, Carabao Cup, la liga femenil inglesa y la Copa de Campeones de Concacaf.",
  "La Liga, Eredivisie, the FA Cup and Copa del Rey, in the ESPN app.": "La Liga, Eredivisie, FA Cup y Copa del Rey, en la app de ESPN.",
  "Everything in ESPN+, plus games on ESPN, ESPN2, ESPN Deportes and ABC, in the ESPN app.": "Todo lo de ESPN+, m\xE1s los partidos de ESPN, ESPN2, ESPN Deportes y ABC, en la app de ESPN.",
  "Every MLS game and the Leagues Cup, included with a standard Apple TV subscription.": "Todos los partidos de la MLS y la Leagues Cup, incluidos con la suscripci\xF3n normal de Apple TV.",
  "Every game on FOX, FS1, FS2 and FOX Deportes: national-team tournaments, European qualifiers, the Concacaf Nations League and selected Saudi Pro League games.": "Todos los partidos de FOX, FS1, FS2 y FOX Deportes: torneos de selecciones, eliminatorias europeas, la Liga de Naciones de Concacaf y algunos partidos de la Liga Saud\xED.",
  "U.S. national team games shown on TNT, TBS and truTV.": "Los partidos de la selecci\xF3n de Estados Unidos que pasan TNT, TBS y truTV.",
  "In Spanish: most Liga MX games of fourteen clubs, Copa Libertadores from 2027, and games shown on Univision and UniM\xE1s. Some are only on the TUDN channel.": "En espa\xF1ol: la mayor\xEDa de los partidos de catorce clubes de la Liga MX, la Copa Libertadores desde 2027, y los de Univision y UniM\xE1s. Algunos van solo por el canal TUDN.",
  "FIFA Club World Cup and selected Champions League games.": "Mundial de Clubes y algunos partidos de la Champions League.",
  "The TV channel, in English and in Spanish: the big games of Ligue 1, Portugal's league and the Turkish S\xFCper Lig. Also inside Fubo and Fanatiz.": "El canal de TV, en ingl\xE9s y en espa\xF1ol: los partidos grandes de la Ligue 1, la liga de Portugal y la S\xFCper Lig de Turqu\xEDa. Tambi\xE9n viene en Fubo y Fanatiz.",
  "beIN's app: every game of Ligue 1, Portugal's league and the Turkish S\xFCper Lig, also those that are not on TV. Included with the beIN SPORTS channel.": "La app de beIN: todos los partidos de la Ligue 1, la liga de Portugal y la S\xFCper Lig de Turqu\xEDa, tambi\xE9n los que no van por TV. Viene incluida con el canal beIN SPORTS.",
  "Argentina's and Brazil's leagues, and the beIN SPORTS channels.": "Las ligas de Argentina y Brasil, y los canales de beIN SPORTS.",
  "Friday NWSL games, and a few others a season. Shown on a game when it is listed there.": "Los partidos de los viernes de la NWSL y unos cuantos m\xE1s por temporada. Aparece en un partido cuando la gu\xEDa lo confirma.",
  "The Women's World Cup, June 24 to July 25, 2027.": "El Mundial Femenil, del 24 de junio al 25 de julio de 2027.",
  "Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels, TNT, Telemundo and Univision.": "Trae NBC, USA Network, CBS, FOX, FS1, los canales de ESPN, TNT, Telemundo y Univision.",
  "Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels, TNT, Telemundo and Univision. Includes ESPN+.": "Trae NBC, USA Network, CBS, FOX, FS1, los canales de ESPN, TNT, Telemundo y Univision. Incluye ESPN+.",
  "Carries NBC, CBS, FOX, FS1, the ESPN channels, Telemundo and beIN SPORTS. No USA Network and no TNT.": "Trae NBC, CBS, FOX, FS1, los canales de ESPN, Telemundo y beIN SPORTS. No trae USA Network ni TNT.",
  "Carries USA Network, FS1, TNT and TBS. NBC and FOX only in some cities.": "Trae USA Network, FS1, TNT y TBS. NBC y FOX, solo en algunas ciudades.",
  "Carries ESPN, ESPN2, TNT and TBS.": "Trae ESPN, ESPN2, TNT y TBS.",
  "Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels and TNT.": "Trae NBC, USA Network, CBS, FOX, FS1, los canales de ESPN y TNT.",
  "A regular TV package with the main broadcast and sports channels.": "Un paquete de TV normal, con los principales canales abiertos y de deportes.",
  "Most Bundesliga games, free.": "La mayor\xEDa de los partidos de la Bundesliga, gratis.",
  "MLS NEXT Pro, live and free.": "MLS NEXT Pro, en vivo y gratis.",
  "Selected Ligue 1 games from beIN, free.": "Algunos partidos de la Ligue 1 de beIN, gratis.",
  "A free soccer channel from CBS with selected live games, some Liga MX in English among them.": "Un canal gratis de f\xFAtbol de CBS con algunos partidos en vivo, entre ellos varios de la Liga MX en ingl\xE9s.",
  "Broadcast TV. Free with an antenna. Its Premier League games also stream on Peacock.": "TV abierta. Gratis con antena. Sus partidos de la Premier League tambi\xE9n est\xE1n en Peacock.",
  "The cable home of the Premier League: around half the games, not on Peacock live.": "La casa de la Premier League en cable: cerca de la mitad de los partidos, que no est\xE1n en vivo en Peacock.",
  "Shows some of the games that are otherwise only on Peacock.": "Pasa algunos de los partidos que, si no, solo est\xE1n en Peacock.",
  "TSN's full streaming plan: every La Liga game, most of them on no TV channel, plus everything on the TSN channels.": "El plan completo de TSN en streaming: todos los partidos de La Liga, casi todos fuera de la TV, m\xE1s todo lo de los canales TSN.",
  "In Spanish: a free sports channel from Telemundo with a Serie A or Bundesliga game on some weekends.": "En espa\xF1ol: un canal deportivo gratis de Telemundo, con alg\xFAn partido de la Serie A o la Bundesliga ciertos fines de semana.",
  "In Spanish. Broadcast TV, free with an antenna. Premier League, Serie A, Bundesliga and Liga MX games.": "En espa\xF1ol. TV abierta, gratis con antena. Partidos de la Premier League, la Serie A, la Bundesliga y la Liga MX.",
  "In Spanish. Broadcast TV, free with an antenna.": "En espa\xF1ol. TV abierta, gratis con antena.",
  "In Spanish. Cable channel from Telemundo.": "En espa\xF1ol. Canal de cable de Telemundo.",
  "Broadcast TV. Free with an antenna.": "TV abierta. Gratis con antena.",
  "Cable channel with selected Champions League and Serie A games.": "Canal de cable con algunos partidos de la Champions League y la Serie A.",
  "FOX Sports cable channel.": "Canal de cable de FOX Sports.",
  "In Spanish. FOX Sports cable channel.": "En espa\xF1ol. Canal de cable de FOX Sports.",
  "Cable channel.": "Canal de cable.",
  "In Spanish. Cable channel.": "En espa\xF1ol. Canal de cable.",
  "Cable channel. Its soccer also streams on HBO Max.": "Canal de cable. Su f\xFAtbol tambi\xE9n est\xE1 en HBO Max.",
  "In Spanish. Cable sports channel from Univision.": "En espa\xF1ol. Canal de deportes por cable de Univision.",
  /* ---------- Services: Canada ---------- */
  "Champions League, Europa League, Conference League, Bundesliga, the Carabao Cup, England's Championship and the UEFA Nations League.": "Champions League, Europa League, Conference League, Bundesliga, Carabao Cup, la Championship inglesa y la Liga de Naciones de la UEFA.",
  "Everything on DAZN, plus the Premier League and Serie A through Fubo Sports.": "Todo lo de DAZN, m\xE1s la Premier League y la Serie A por Fubo Sports.",
  "Every Premier League game, and Serie A.": "Todos los partidos de la Premier League, y la Serie A.",
  "The five TSN channels, on TV or with TSN Standard: the Northern Super League, a La Liga game most weeks, and selected Champions League, NWSL, MLS and Canada national-team games.": "Los cinco canales de TSN, en la TV o con TSN Standard: la Northern Super League, un partido de La Liga casi cada semana, y algunos de la Champions League, la NWSL, la MLS y las selecciones de Canad\xE1.",
  "The Canadian Premier League, Canada's national teams, the Concacaf Champions Cup, Nations League and Gold Cup, plus selected Bundesliga and NWSL games.": "La Canadian Premier League, las selecciones de Canad\xE1, la Copa de Campeones, la Liga de Naciones y la Copa Oro de Concacaf, m\xE1s algunos partidos de la Bundesliga y la NWSL.",
  "Every MLS game and the Leagues Cup.": "Todos los partidos de la MLS y la Leagues Cup.",
  "England's Women's Super League, plus selected FA Cup and Eredivisie games. On TV or in Sportsnet's own app.": "La liga femenil inglesa, m\xE1s algunos partidos de la FA Cup y la Eredivisie. En la TV o en la app de Sportsnet.",
  "Ligue 1, the Turkish S\xFCper Lig and Liga Portugal.": "Ligue 1, la S\xFCper Lig de Turqu\xEDa y la liga de Portugal.",
  "In French: selected La Liga, MLS, Northern Super League and Canada national-team games.": "En franc\xE9s: algunos partidos de La Liga, la MLS, la Northern Super League y las selecciones de Canad\xE1.",
  "A TV package with the TSN, RDS and Sportsnet channels.": "Un paquete de TV con los canales de TSN, RDS y Sportsnet.",
  /* ---------- Services: Mexico ---------- */
  "Home games of Am\xE9rica, Cruz Azul, Pumas, Monterrey, Toluca, Atlas and Santos Laguna, also shown on TUDN.": "Los partidos de local de Am\xE9rica, Cruz Azul, Pumas, Monterrey, Toluca, Atlas y Santos Laguna, que tambi\xE9n pasa TUDN.",
  "Half of the Champions League and the Premier League, the Bundesliga, Ligue 1, the Concacaf Champions Cup, and Liga MX home games of nine clubs.": "La mitad de la Champions League y de la Premier League, la Bundesliga, la Ligue 1, la Copa de Campeones de Concacaf y los partidos de local de nueve clubes de la Liga MX.",
  "The other half of the Champions League and the Premier League, and the FA Cup. Some games are also on TNT.": "La otra mitad de la Champions League y de la Premier League, y la FA Cup. Algunos partidos tambi\xE9n van por TNT.",
  "Serie A, the Eredivisie, the Carabao Cup, Copa Libertadores, half of the Europa League, and home games of Atl\xE9tico San Luis.": "Serie A, Eredivisie, Carabao Cup, Copa Libertadores, la mitad de la Europa League y los partidos de local del Atl\xE9tico San Luis.",
  "Every home game of Chivas, and selected games of the Mexico national team.": "Todos los partidos de local de Chivas y algunos de la Selecci\xF3n Mexicana.",
  "Every MLS game and most of the Leagues Cup.": "Todos los partidos de la MLS y la mayor\xEDa de la Leagues Cup.",
  "The 2027 Gold Cup and the Concacaf Nations League finals.": "La Copa Oro 2027 y las finales de la Liga de Naciones de Concacaf.",
  "Every La Liga game. It comes with Sky and izzi; no streaming app sells it on its own.": "Todos los partidos de La Liga. Viene con Sky y con izzi; ninguna app de streaming lo vende por separado.",
  "A TV package with the TUDN, ESPN, FOX and TNT channels. Packages differ, so check yours.": "Un paquete de TV con los canales de TUDN, ESPN, FOX y TNT. Cada paquete es distinto: revisa el tuyo.",
  "Mexico national team games, and selected Liga MX and La Liga games. Free on open TV.": "Los partidos de la Selecci\xF3n Mexicana y algunos de la Liga MX y de La Liga. Gratis en TV abierta.",
  "Home games of Tigres, Puebla, Ju\xE1rez and Atlante, and Mexico national team games. Free on open TV.": "Los partidos de local de Tigres, Puebla, Ju\xE1rez y Atlante, y los de la Selecci\xF3n Mexicana. Gratis en TV abierta.",
  "Half of the Europa League and Conference League, and three games a round of Portugal's league, free on its YouTube channel.": "La mitad de la Europa League y de la Conference League, y tres partidos por jornada de la liga de Portugal, gratis en su canal de YouTube.",
  "Selected Liga MX Femenil games.": "Algunos partidos de la Liga MX Femenil.",
  "Pay-TV channel. Its Liga MX games are also on ViX Premium.": "Canal de TV de paga. Sus partidos de la Liga MX tambi\xE9n est\xE1n en ViX Premium.",
  "Pay-TV channel with some of HBO Max's games.": "Canal de TV de paga con algunos de los partidos de HBO Max."
};
var things = {
  game: ["partido", "partidos"],
  team: ["equipo", "equipos"],
  competition: ["competencia", "competencias"],
  "team or competition": ["equipo o competencia", "equipos y competencias"],
  player: ["jugador", "jugadores"],
  app: ["app", "apps"],
  goal: ["gol", "goles"],
  assist: ["asistencia", "asistencias"],
  shot: ["tiro", "tiros"],
  "key pass": ["pase clave", "pases clave"],
  dribble: ["regate", "regates"],
  "yellow card": ["amarilla", "amarillas"],
  "red card": ["roja", "rojas"],
  season: ["temporada", "temporadas"]
};
var SPANISH = { phrases, things, names: NAMES };

// src/words/fr.ts
init_define_import_meta_env();

// src/words/fr-names.ts
init_define_import_meta_env();
var countries2 = {
  Afghanistan: "Afghanistan",
  Albania: "Albanie",
  Algeria: "Alg\xE9rie",
  "American Samoa": "Samoa am\xE9ricaines",
  Andorra: "Andorre",
  Angola: "Angola",
  Anguilla: "Anguilla",
  "Antigua and Barbuda": "Antigua-et-Barbuda",
  Argentina: "Argentine",
  Armenia: "Arm\xE9nie",
  Aruba: "Aruba",
  Australia: "Australie",
  Austria: "Autriche",
  Azerbaijan: "Azerba\xEFdjan",
  Bahamas: "Bahamas",
  Bahrain: "Bahre\xEFn",
  Bangladesh: "Bangladesh",
  Barbados: "Barbade",
  Belarus: "Bi\xE9lorussie",
  Belgium: "Belgique",
  Belize: "Belize",
  Benin: "B\xE9nin",
  Bermuda: "Bermudes",
  Bhutan: "Bhoutan",
  Bolivia: "Bolivie",
  Bosnia: "Bosnie",
  "Bosnia & Herzegovina": "Bosnie-Herz\xE9govine",
  "Bosnia and Herzegovina": "Bosnie-Herz\xE9govine",
  "Bosnia-Herzegovina": "Bosnie-Herz\xE9govine",
  "Bosnia Herzegovina": "Bosnie-Herz\xE9govine",
  Botswana: "Botswana",
  Brazil: "Br\xE9sil",
  "British Virgin Islands": "\xCEles Vierges britanniques",
  Brunei: "Brunei",
  "Brunei Darussalam": "Brunei",
  Bulgaria: "Bulgarie",
  "Burkina Faso": "Burkina Faso",
  Burundi: "Burundi",
  Cambodia: "Cambodge",
  Cameroon: "Cameroun",
  Canada: "Canada",
  "Cape Verde": "Cap-Vert",
  "Cape Verde Islands": "Cap-Vert",
  "Cayman Islands": "\xCEles Ca\xEFmans",
  "Central African Republic": "R\xE9publique centrafricaine",
  Chad: "Tchad",
  Chile: "Chili",
  China: "Chine",
  "China PR": "Chine",
  "Chinese Taipei": "Taipei chinois",
  Colombia: "Colombie",
  Comoros: "Comores",
  Congo: "Congo",
  "Congo DR": "RD Congo",
  "DR Congo": "RD Congo",
  "Cook Islands": "\xCEles Cook",
  "Costa Rica": "Costa Rica",
  "C\xF4te d'Ivoire": "C\xF4te d'Ivoire",
  Crimea: "Crim\xE9e",
  Croatia: "Croatie",
  Cuba: "Cuba",
  Curacao: "Cura\xE7ao",
  Cura\u00E7ao: "Cura\xE7ao",
  Cyprus: "Chypre",
  Czechia: "Tch\xE9quie",
  "Czech Republic": "Tch\xE9quie",
  Denmark: "Danemark",
  Djibouti: "Djibouti",
  Dominica: "Dominique",
  "Dominican Republic": "R\xE9publique dominicaine",
  Ecuador: "\xC9quateur",
  Egypt: "\xC9gypte",
  "El Salvador": "Salvador",
  England: "Angleterre",
  "Equatorial Guinea": "Guin\xE9e \xE9quatoriale",
  Eritrea: "\xC9rythr\xE9e",
  Estonia: "Estonie",
  Eswatini: "Eswatini",
  Ethiopia: "\xC9thiopie",
  "Faroe Islands": "\xCEles F\xE9ro\xE9",
  Fiji: "Fidji",
  Finland: "Finlande",
  France: "France",
  "French Guiana": "Guyane fran\xE7aise",
  "FYR Macedonia": "Mac\xE9doine du Nord",
  Gabon: "Gabon",
  Gambia: "Gambie",
  Georgia: "G\xE9orgie",
  Germany: "Allemagne",
  Ghana: "Ghana",
  Gibraltar: "Gibraltar",
  Greece: "Gr\xE8ce",
  Grenada: "Grenade",
  Guadeloupe: "Guadeloupe",
  Guam: "Guam",
  Guatemala: "Guatemala",
  Guinea: "Guin\xE9e",
  "Guinea-Bissau": "Guin\xE9e-Bissau",
  Guyana: "Guyana",
  Haiti: "Ha\xEFti",
  Honduras: "Honduras",
  "Hong Kong": "Hong Kong",
  Hungary: "Hongrie",
  Iceland: "Islande",
  India: "Inde",
  Indonesia: "Indon\xE9sie",
  Iran: "Iran",
  Iraq: "Irak",
  Ireland: "Irlande",
  "Rep. Of Ireland": "Irlande",
  "Republic of Ireland": "Irlande",
  Israel: "Isra\xEBl",
  Italy: "Italie",
  "Ivory Coast": "C\xF4te d'Ivoire",
  Jamaica: "Jama\xEFque",
  Japan: "Japon",
  Jordan: "Jordanie",
  Kazakhstan: "Kazakhstan",
  Kenya: "Kenya",
  "Korea DPR": "Cor\xE9e du Nord",
  "North Korea": "Cor\xE9e du Nord",
  "South Korea": "Cor\xE9e du Sud",
  "Korea Republic": "Cor\xE9e du Sud",
  Kosovo: "Kosovo",
  Kuwait: "Kowe\xEFt",
  Kyrgyzstan: "Kirghizistan",
  Laos: "Laos",
  Latvia: "Lettonie",
  Lebanon: "Liban",
  Lesotho: "Lesotho",
  Liberia: "Lib\xE9ria",
  Libya: "Libye",
  Liechtenstein: "Liechtenstein",
  Lithuania: "Lituanie",
  Luxembourg: "Luxembourg",
  Macao: "Macao",
  Macau: "Macao",
  Macedonia: "Mac\xE9doine du Nord",
  "North Macedonia": "Mac\xE9doine du Nord",
  Madagascar: "Madagascar",
  Malawi: "Malawi",
  Malaysia: "Malaisie",
  Maldives: "Maldives",
  Mali: "Mali",
  Malta: "Malte",
  Martinique: "Martinique",
  Mauritania: "Mauritanie",
  Mauritius: "Maurice",
  Mexico: "Mexique",
  Moldova: "Moldavie",
  Monaco: "Monaco",
  Mongolia: "Mongolie",
  Montenegro: "Mont\xE9n\xE9gro",
  Montserrat: "Montserrat",
  Morocco: "Maroc",
  Mozambique: "Mozambique",
  Myanmar: "Myanmar",
  Namibia: "Namibie",
  Nepal: "N\xE9pal",
  Netherlands: "Pays-Bas",
  "New Caledonia": "Nouvelle-Cal\xE9donie",
  "New Zealand": "Nouvelle-Z\xE9lande",
  Nicaragua: "Nicaragua",
  Niger: "Niger",
  Nigeria: "Nig\xE9ria",
  "Northern Ireland": "Irlande du Nord",
  Norway: "Norv\xE8ge",
  Oman: "Oman",
  Pakistan: "Pakistan",
  Palestine: "Palestine",
  Panama: "Panama",
  "Papua New Guinea": "Papouasie-Nouvelle-Guin\xE9e",
  Paraguay: "Paraguay",
  Peru: "P\xE9rou",
  Philippines: "Philippines",
  Poland: "Pologne",
  Portugal: "Portugal",
  "Puerto Rico": "Porto Rico",
  Qatar: "Qatar",
  Reunion: "La R\xE9union",
  Romania: "Roumanie",
  Russia: "Russie",
  Rwanda: "Rwanda",
  "Saint Kitts and Nevis": "Saint-Kitts-et-Nevis",
  "St. Kitts and Nevis": "Saint-Kitts-et-Nevis",
  "Saint Lucia": "Sainte-Lucie",
  "St. Lucia": "Sainte-Lucie",
  "Saint Vincent and the Grenadines": "Saint-Vincent-et-les-Grenadines",
  "St. Vincent / Grenadines": "Saint-Vincent-et-les-Grenadines",
  Samoa: "Samoa",
  "San Marino": "Saint-Marin",
  "Sao Tome and Principe": "Sao Tom\xE9-et-Principe",
  "Saudi Arabia": "Arabie saoudite",
  Scotland: "\xC9cosse",
  Senegal: "S\xE9n\xE9gal",
  Serbia: "Serbie",
  Seychelles: "Seychelles",
  "Sierra Leone": "Sierra Leone",
  Singapore: "Singapour",
  "Sint Maarten": "Saint-Martin (partie n\xE9erlandaise)",
  Slovakia: "Slovaquie",
  Slovenia: "Slov\xE9nie",
  "Solomon Islands": "\xCEles Salomon",
  Somalia: "Somalie",
  "South Africa": "Afrique du Sud",
  "South Sudan": "Soudan du Sud",
  Spain: "Espagne",
  "Sri Lanka": "Sri Lanka",
  Sudan: "Soudan",
  Suriname: "Suriname",
  Sweden: "Su\xE8de",
  Switzerland: "Suisse",
  Syria: "Syrie",
  Tahiti: "Tahiti",
  Tajikistan: "Tadjikistan",
  Tanzania: "Tanzanie",
  Thailand: "Tha\xEFlande",
  "Timor-Leste": "Timor oriental",
  Togo: "Togo",
  Tonga: "Tonga",
  "Trinidad and Tobago": "Trinit\xE9-et-Tobago",
  Tunisia: "Tunisie",
  Turkey: "Turquie",
  T\u00FCrkiye: "Turquie",
  Turkmenistan: "Turkm\xE9nistan",
  "Turks and Caicos Islands": "\xCEles Turques-et-Ca\xEFques",
  Uganda: "Ouganda",
  Ukraine: "Ukraine",
  "United Arab Emirates": "\xC9mirats arabes unis",
  Uruguay: "Uruguay",
  "US Virgin Islands": "\xCEles Vierges am\xE9ricaines",
  USA: "\xC9tats-Unis",
  "United States": "\xC9tats-Unis",
  Uzbekistan: "Ouzb\xE9kistan",
  Vanuatu: "Vanuatu",
  Venezuela: "Venezuela",
  Vietnam: "Vietnam",
  Wales: "Pays de Galles",
  World: "Monde",
  Yemen: "Y\xE9men",
  Zambia: "Zambie",
  Zanzibar: "Zanzibar",
  Zimbabwe: "Zimbabwe"
};
var teams2 = {
  // Quebec, Canada and MLS
  "CF Montreal": "CF Montr\xE9al",
  "CF Montr\xE9al": "CF Montr\xE9al",
  "Supra du Quebec": "Supra du Qu\xE9bec",
  "FC Supra du Quebec": "Supra du Qu\xE9bec",
  "Montreal Roses": "Roses de Montr\xE9al",
  "Montr\xE9al Roses": "Roses de Montr\xE9al",
  // France
  "Paris Saint Germain": "Paris Saint-Germain",
  "Estac Troyes": "Troyes",
  "Stade Brestois 29": "Brest",
  "Saint Etienne": "Saint-\xC9tienne",
  PAU: "Pau",
  "RED Star FC 93": "Red Star",
  "Clermont Foot": "Clermont",
  Orleans: "Orl\xE9ans",
  "Bourg-en-bresse 01": "Bourg-en-Bresse",
  "Le Puy Foot": "Le Puy",
  Villefranche: "Villefranche",
  "Fleury 91": "Fleury",
  "FC Fleury 91": "Fleury",
  "Thionville Lusitanos": "Thionville",
  // Belgium and Switzerland
  Antwerp: "Anvers",
  "Cercle Brugge": "Cercle de Bruges",
  "Club Brugge": "Club de Bruges",
  "Club Brugge KV": "Club de Bruges",
  Gent: "La Gantoise",
  "KV Mechelen": "Malines",
  "KVC Westerlo": "Westerlo",
  Kortrijk: "Courtrai",
  "OH Leuven": "Louvain",
  "RAAL La Louvi\xE8re": "La Louvi\xE8re",
  "SK Beveren": "Beveren",
  "St. Truiden": "Saint-Trond",
  "Standard Liege": "Standard de Li\xE8ge",
  "Union St. Gilloise": "Union Saint-Gilloise",
  "BSC Young Boys": "Young Boys",
  "FC Basel 1893": "B\xE2le",
  "FC Luzern": "Lucerne",
  "FC ST. Gallen": "Saint-Gall",
  "FC Sion": "Sion",
  "FC Thun": "Thoune",
  "FC Zurich": "Zurich",
  "Servette FC": "Servette",
  // Spain
  Alaves: "Alav\xE9s",
  Almeria: "Almeria",
  "Athletic Club": "Athletic Bilbao",
  "Atletico Madrid": "Atl\xE9tico de Madrid",
  "Atl\xE9tico Madrid": "Atl\xE9tico de Madrid",
  Cadiz: "Cadix",
  Cordoba: "Cordoue",
  Castellon: "Castell\xF3n",
  "Deportivo La Coruna": "La Corogne",
  "Granada CF": "Grenade",
  Leganes: "Legan\xE9s",
  Mallorca: "Majorque",
  Sevilla: "S\xE9ville",
  "Sporting Gijon": "Sporting Gij\xF3n",
  Valencia: "Valence",
  Zaragoza: "Saragosse",
  Barcelona: "Barcelone",
  // Italy
  "AC Milan": "Milan",
  "AS Roma": "AS Rome",
  Bologna: "Bologne",
  "Hellas Verona": "Hellas V\xE9rone",
  Inter: "Inter Milan",
  Napoli: "Naples",
  Venezia: "Venise",
  Mantova: "Mantoue",
  Padova: "Padoue",
  Palermo: "Palerme",
  "Vicenza Virtus": "Vicence",
  // Germany and Austria
  "1. FC K\xF6ln": "Cologne",
  "1. FC N\xFCrnberg": "Nuremberg",
  "1. FC Heidenheim": "Heidenheim",
  "1. FC Magdeburg": "Magdebourg",
  "1. FC Kaiserslautern": "Kaiserslautern",
  "1899 Hoffenheim": "Hoffenheim",
  "Bayern M\xFCnchen": "Bayern Munich",
  "Bayern Munich": "Bayern Munich",
  "Borussia M\xF6nchengladbach": "M\xF6nchengladbach",
  "Eintracht Frankfurt": "Eintracht Francfort",
  "FC Augsburg": "Augsbourg",
  "FC Schalke 04": "Schalke 04",
  "FSV Mainz 05": "Mayence",
  "Hamburger SV": "Hambourg",
  "Hannover 96": "Hanovre 96",
  "SC Freiburg": "Fribourg",
  "SC Paderborn 07": "Paderborn",
  "VfL Wolfsburg": "Wolfsburg",
  "Werder Bremen": "Werder Br\xEAme",
  "Dynamo Dresden": "Dynamo Dresde",
  "Austria Vienna": "Austria Vienne",
  "Rapid Vienna": "Rapid Vienne",
  "Red Bull Salzburg": "Red Bull Salzbourg",
  // The rest of Europe
  "FC Copenhagen": "Copenhague",
  "FC Porto": "Porto",
  Famalicao: "Famalic\xE3o",
  "GIL Vicente": "Gil Vicente",
  Maritimo: "Mar\xEDtimo",
  "Academico Viseu": "Acad\xE9mico de Viseu",
  "Slavia Praha": "Slavia Prague",
  "Slavia Prague": "Slavia Prague",
  "Sparta Praha": "Sparta Prague",
  "Sparta Prague": "Sparta Prague",
  "Dynamo Kyiv": "Dynamo Kiev",
  "FK Crvena Zvezda": "\xC9toile rouge de Belgrade",
  "Red Star Belgrade": "\xC9toile rouge de Belgrade",
  "FK Partizan": "Partizan Belgrade",
  "AEK Athens FC": "AEK Ath\xE8nes",
  "Aris Thessalonikis": "Aris Salonique",
  "Olympiakos Piraeus": "Olympiakos",
  "Legia Warszawa": "Legia Varsovie",
  "Lech Poznan": "Lech Pozna\u0144",
  "Wisla Krakow": "Wisla Cracovie",
  "Cracovia Krakow": "Cracovia",
  "Dinamo Bucuresti": "Dinamo Bucarest",
  "Ferencvarosi TC": "Ferencv\xE1ros",
  "IFK Goteborg": "IFK G\xF6teborg",
  "Beitar Jerusalem": "Beitar J\xE9rusalem",
  "Omonia Nicosia": "Omonia Nicosie",
  "GO Ahead Eagles": "Go Ahead Eagles",
  "PEC Zwolle": "Zwolle",
  // North Africa
  "ES Tunis": "Esp\xE9rance de Tunis",
  "ES Sahel": "\xC9toile du Sahel",
  "CS Sfaxien": "Sfax",
  "CA Bizertin": "Bizerte",
  "US Monastirienne": "Monastir",
  "ES Setif": "ES S\xE9tif",
  "Moghreb Tetouan": "Moghreb T\xE9touan",
  "Difaa EL Jadida": "Difa\xE2 El Jadida",
  // Latin America, whose accents the source leaves out
  "Club America": "Am\xE9rica",
  "Club Am\xE9rica": "Am\xE9rica",
  "Guadalajara Chivas": "Chivas",
  "Chivas Guadalajara": "Chivas",
  "U.N.A.M. - Pumas": "Pumas",
  "Pumas UNAM": "Pumas",
  "Tigres UANL": "Tigres",
  Leon: "Le\xF3n",
  "Club Queretaro": "Quer\xE9taro",
  "Club Tijuana": "Tijuana",
  "FC Juarez": "Ju\xE1rez",
  "FC Ju\xE1rez": "Ju\xE1rez",
  "Atletico San Luis": "Atl\xE9tico San Luis",
  "Argentinos JRS": "Argentinos Juniors",
  "Atletico Tucuman": "Atl\xE9tico Tucum\xE1n",
  "Belgrano Cordoba": "Belgrano",
  "Central Cordoba de Santiago": "Central C\xF3rdoba",
  "Defensa Y Justicia": "Defensa y Justicia",
  "Estudiantes L.P.": "Estudiantes de La Plata",
  "Gimnasia L.P.": "Gimnasia de La Plata",
  Huracan: "Hurac\xE1n",
  "Independ. Rivadavia": "Independiente Rivadavia",
  "Instituto Cordoba": "Instituto",
  Lanus: "Lan\xFAs",
  "Newells Old Boys": "Newell's Old Boys",
  "Talleres Cordoba": "Talleres",
  "Union Santa Fe": "Uni\xF3n de Santa Fe",
  "Velez Sarsfield": "V\xE9lez Sarsfield",
  Penarol: "Pe\xF1arol",
  "Club Nacional": "Nacional",
  "Cerro Porteno": "Cerro Porte\xF1o",
  "LDU de Quito": "LDU Quito",
  "Atletico Nacional": "Atl\xE9tico Nacional",
  "America de Cali": "Am\xE9rica de Cali",
  "Atletico-MG": "Atl\xE9tico Mineiro",
  "Atletico Paranaense": "Athletico Paranaense",
  Ceara: "Cear\xE1",
  Gremio: "Gr\xEAmio",
  "Sao Paulo": "S\xE3o Paulo",
  "Vasco DA Gama": "Vasco da Gama",
  Vitoria: "Vit\xF3ria"
};
var leagues2 = {
  other: "Soccer",
  "1": "Coupe du monde de la FIFA|Coupe du monde",
  "2": "Ligue des champions de l'UEFA|Ligue des champions",
  "3": "Ligue Europa de l'UEFA|Ligue Europa",
  "4": "Championnat d'Europe de l'UEFA|Euro",
  "5": "Ligue des nations de l'UEFA|Ligue des nations UEFA",
  "6": "Coupe d'Afrique des nations",
  "7": "Coupe d'Asie de l'AFC|Coupe d'Asie",
  "8": "Coupe du monde f\xE9minine de la FIFA|Coupe du monde f\xE9minine",
  "10": "Matchs amicaux",
  "12": "Ligue des champions de la CAF|Ligue des champions CAF",
  "15": "Coupe du monde des clubs de la FIFA|Coupe du monde des clubs",
  "16": "Coupe des champions de la CONCACAF|Coupe des champions CONCACAF",
  "19": "Championnat d'Afrique des nations",
  "20": "Coupe de la conf\xE9d\xE9ration de la CAF|Coupe de la conf\xE9d\xE9ration",
  "21": "Coupe des conf\xE9d\xE9rations",
  "22": "Gold Cup de la CONCACAF|Gold Cup",
  "25": "Coupe du Golfe",
  "29": "Qualifications au Mondial \xB7 Afrique|Qualif. Mondial \xB7 Afrique",
  "30": "Qualifications au Mondial \xB7 Asie|Qualif. Mondial \xB7 Asie",
  "31": "Qualifications au Mondial \xB7 CONCACAF|Qualif. Mondial \xB7 CONCACAF",
  "32": "Qualifications au Mondial \xB7 UEFA|Qualif. Mondial \xB7 UEFA",
  "33": "Qualifications au Mondial \xB7 Oc\xE9anie|Qualif. Mondial \xB7 Oc\xE9anie",
  "34": "Qualifications au Mondial \xB7 CONMEBOL|Qualif. Mondial \xB7 CONMEBOL",
  "35": "Qualifications \xE0 la Coupe d'Asie|Qualif. Coupe d'Asie",
  "36": "Qualifications \xE0 la Coupe d'Afrique des nations|Qualif. Coupe d'Afrique",
  "37": "Barrage intercontinental pour le Mondial|Barrage pour le Mondial",
  "38": "Euro U21",
  "44": "Women's Super League \xB7 Angleterre|Women's Super League",
  "48": "Carabao Cup",
  "64": "Premi\xE8re Ligue f\xE9minine \xB7 France|Premi\xE8re Ligue f\xE9minine",
  "81": "Coupe d'Allemagne (DFB-Pokal)|Coupe d'Allemagne",
  "94": "Championnat du Portugal",
  "128": "Championnat d'Argentine",
  "137": "Coupe d'Italie",
  "142": "Liga F \xB7 Espagne|Liga F",
  "143": "Coupe du Roi \xB7 Espagne|Coupe du Roi",
  "179": "Premiership d'\xC9cosse",
  "203": "S\xFCper Lig de Turquie|S\xFCper Lig",
  "218": "Bundesliga d'Autriche",
  "259": "Championnat canadien",
  "307": "Saudi Pro League",
  "479": "Premi\xE8re Ligue canadienne",
  "480": "Jeux olympiques, hommes|JO hommes",
  "490": "Coupe du monde U20",
  "493": "Euro U19",
  "524": "Jeux olympiques, femmes|JO femmes",
  "525": "Ligue des champions f\xE9minine de l'UEFA|Ligue des champions f\xE9minine",
  "531": "Supercoupe de l'UEFA|Supercoupe UEFA",
  "533": "Supercoupe d'Afrique",
  "536": "Ligue des nations de la CONCACAF|Ligue des nations CONCACAF",
  "537": "Championnat U20 de la CONCACAF|CONCACAF U20",
  "540": "Copa Libertadores U20",
  "541": "Recopa Sudamericana",
  "547": "Supercoupe d'Italie",
  "556": "Supercoupe d'Espagne",
  "587": "Coupe du monde U17",
  "666": "Matchs amicaux f\xE9minins",
  "667": "Matchs amicaux de clubs",
  "743": "Euro f\xE9minin",
  "767": "Ligue CONCACAF",
  "773": "Championnat sud-am\xE9ricain U20",
  "804": "Coupe des Cara\xEFbes",
  "805": "Coupe d'Am\xE9rique centrale",
  "808": "Qualifications \xE0 la Ligue des nations de la CONCACAF|Qualif. Ligue des nations",
  "848": "Ligue Conf\xE9rence de l'UEFA|Ligue Conf\xE9rence",
  "858": "Qualifications \xE0 la Gold Cup|Qualif. Gold Cup",
  "860": "Coupe arabe",
  "880": "Qualifications \xE0 la Coupe du monde f\xE9minine \xB7 UEFA|Qualif. Mondial f\xE9minin",
  "897": "Coupe d'Asie f\xE9minine",
  "913": "Finalissima",
  "920": "Coupe du monde f\xE9minine U20",
  "921": "Euro U17",
  "922": "Coupe d'Afrique des nations f\xE9minine|Coupe d'Afrique f\xE9minine",
  "926": "Copa Am\xE9rica f\xE9minine",
  "927": "Qualifications \xE0 la Coupe du monde f\xE9minine \xB7 CONCACAF|Qualif. Mondial f\xE9minin",
  "949": "Copa Libertadores f\xE9minine",
  "950": "Coupe du monde f\xE9minine U17",
  "960": "Qualifications \xE0 l'Euro|Qualif. Euro",
  "963": "Championnat U17 de la CONCACAF|CONCACAF U17",
  "1028": "Coupe d'Am\xE9rique centrale de la CONCACAF|Coupe d'Am\xE9rique centrale",
  "1040": "Ligue des nations f\xE9minine de l'UEFA|Ligue des nations f\xE9minine",
  "1045": "Jeux panam\xE9ricains",
  "1046": "Qualifications \xE0 la Gold Cup W|Qualif. Gold Cup W",
  "1057": "Gold Cup W",
  "1083": "Qualifications \xE0 l'Euro f\xE9minin|Qualif. Euro f\xE9minin",
  "1136": "Coupe des champions W de la CONCACAF|Coupe des champions W",
  "1168": "Coupe intercontinentale de la FIFA|Coupe intercontinentale",
  "1182": "Super Ligue du Nord \xB7 Canada|Super Ligue du Nord",
  "1186": "Barrages de la Coupe du monde des clubs|Barrages Mondial des clubs",
  "1191": "Coupe d'Europe f\xE9minine de l'UEFA|Coupe d'Europe f\xE9minine",
  "1206": "Ligue des nations f\xE9minine de la CONMEBOL|Ligue des nations f\xE9minine",
  "1217": "Coupe des championnes de la FIFA|Coupe des championnes",
  "1237": "Jeux d'Am\xE9rique centrale et des Cara\xEFbes|Jeux centram\xE9ricains"
};
var zones2 = {
  EST: "heure de l'Est",
  EDT: "heure de l'Est",
  CST: "heure du Centre",
  CDT: "heure du Centre",
  MST: "heure des Rocheuses",
  MDT: "heure des Rocheuses",
  PST: "heure du Pacifique",
  PDT: "heure du Pacifique",
  AKST: "heure de l'Alaska",
  AKDT: "heure de l'Alaska",
  HST: "heure d'Hawa\xEF",
  AST: "heure de l'Atlantique",
  ADT: "heure de l'Atlantique",
  NST: "heure de Terre-Neuve",
  NDT: "heure de Terre-Neuve",
  "time America/Mexico_City": "heure du centre du Mexique",
  "United States": "\xC9tats-Unis",
  Canada: "Canada",
  Mexico: "Mexique",
  "Caribbean and Central America": "Cara\xEFbes et Am\xE9rique centrale",
  "South America": "Am\xE9rique du Sud",
  Europe: "Europe",
  "Africa and the Middle East": "Afrique et Moyen-Orient",
  "Asia and Oceania": "Asie et Oc\xE9anie",
  "More places": "Autres endroits",
  Africa: "Afrique",
  America: "Am\xE9rique",
  Antarctica: "Antarctique",
  Arctic: "Arctique",
  Asia: "Asie",
  Atlantic: "Atlantique",
  Australia: "Australie",
  Indian: "Oc\xE9an Indien",
  Pacific: "Pacifique",
  "America/New_York": "Est \xB7 New York, Miami",
  "America/Chicago": "Centre \xB7 Chicago, Houston",
  "America/Denver": "Rocheuses \xB7 Denver",
  "America/Los_Angeles": "Pacifique \xB7 Los Angeles, Seattle",
  "Pacific/Honolulu": "Hawa\xEF \xB7 Honolulu",
  "America/Puerto_Rico": "Porto Rico \xB7 San Juan",
  "America/Toronto": "Est \xB7 Montr\xE9al, Qu\xE9bec, Toronto",
  "America/Winnipeg": "Centre \xB7 Winnipeg",
  "America/Edmonton": "Rocheuses \xB7 Calgary, Edmonton",
  "America/Vancouver": "Pacifique \xB7 Vancouver",
  "America/Halifax": "Atlantique \xB7 Halifax, Moncton",
  "America/St_Johns": "Terre-Neuve \xB7 St. John's",
  "America/Mexico_City": "Mexico, Guadalajara, Monterrey",
  "America/Santo_Domingo": "Saint-Domingue",
  "America/Havana": "La Havane",
  "America/Port_of_Spain": "Port-d'Espagne",
  "America/Guatemala": "Guatemala",
  "America/Panama": "Panama",
  "Europe/London": "Londres, Dublin",
  "Europe/Lisbon": "Lisbonne",
  "Atlantic/Canary": "\xCEles Canaries",
  "Europe/Madrid": "Madrid, Barcelone",
  "Europe/Brussels": "Bruxelles, Amsterdam",
  "Europe/Berlin": "Berlin, Munich",
  "Europe/Rome": "Rome, Milan",
  "Europe/Stockholm": "Stockholm, Copenhague, Oslo",
  "Europe/Warsaw": "Varsovie",
  "Europe/Athens": "Ath\xE8nes",
  "Europe/Kiev": "Kyiv",
  "Europe/Istanbul": "Istanbul",
  "Europe/Moscow": "Moscou",
  "Africa/Lagos": "Lagos, Alger, Tunis",
  "Africa/Cairo": "Le Caire",
  "Asia/Riyadh": "Riyad, Doha",
  "Asia/Dubai": "Duba\xEF",
  "Asia/Calcutta": "Mumbai, Delhi",
  "Asia/Dhaka": "Dacca",
  "Asia/Jakarta": "Jakarta",
  "Asia/Singapore": "Singapour, Kuala Lumpur",
  "Asia/Shanghai": "Shanghai, P\xE9kin",
  "Asia/Manila": "Manille",
  "Asia/Seoul": "S\xE9oul",
  "city Addis Ababa": "Addis-Abeba",
  "city Adelaide": "Ad\xE9la\xEFde",
  "city Algiers": "Alger",
  "city Almaty": "Almaty",
  "city Antigua": "Antigua",
  "city Azores": "A\xE7ores",
  "city Baghdad": "Bagdad",
  "city Bahrain": "Bahre\xEFn",
  "city Baku": "Bakou",
  "city Barbados": "Barbade",
  "city Belem": "Bel\xE9m",
  "city Beirut": "Beyrouth",
  "city Bermuda": "Bermudes",
  "city Brunei": "Brunei",
  "city Bucharest": "Bucarest",
  "city Cape Verde": "Cap-Vert",
  "city Cayman": "\xCEles Ca\xEFmans",
  "city Copenhagen": "Copenhague",
  "city Curacao": "Cura\xE7ao",
  "city Damascus": "Damas",
  "city Dominica": "Dominique",
  "city Cordoba": "C\xF3rdoba",
  "city Easter": "\xCEle de P\xE2ques",
  "city El Aaiun": "La\xE2youne",
  "city Faeroe": "\xCEles F\xE9ro\xE9",
  "city Galapagos": "Gal\xE1pagos",
  "city Grenada": "Grenade",
  "city Guernsey": "Guernesey",
  "city Hebron": "H\xE9bron",
  "city Isle of Man": "\xCEle de Man",
  "city Jerusalem": "J\xE9rusalem",
  "city Kabul": "Kaboul",
  "city Katmandu": "Katmandou",
  "city Lome": "Lom\xE9",
  "city Macau": "Macao",
  "city Maceio": "Macei\xF3",
  "city Mauritius": "Maurice",
  "city Merida": "M\xE9rida",
  "city Mogadishu": "Mogadiscio",
  "city Montreal": "Montr\xE9al",
  "city Muscat": "Mascate",
  "city Nicosia": "Nicosie",
  "city Noumea": "Noum\xE9a",
  "city Prague": "Prague",
  "city Rangoon": "Yangon",
  "city Reunion": "La R\xE9union",
  "city Saigon": "H\xF4 Chi Minh-Ville",
  "city San Marino": "Saint-Marin",
  "city Sao Tome": "Sao Tom\xE9",
  "city Sofia": "Sofia",
  "city St Barthelemy": "Saint-Barth\xE9lemy",
  "city St Helena": "Sainte-H\xE9l\xE8ne",
  "city St Kitts": "Saint-Kitts",
  "city St Lucia": "Sainte-Lucie",
  "city St Thomas": "Saint-Thomas",
  "city St Vincent": "Saint-Vincent",
  "city Taipei": "Taipei",
  "city Tashkent": "Tachkent",
  "city Tbilisi": "Tbilissi",
  "city Tehran": "T\xE9h\xE9ran",
  "city Thule": "Thul\xE9",
  "city Tirane": "Tirana",
  "city Tucuman": "Tucum\xE1n",
  "city Ulaanbaatar": "Oulan-Bator",
  "city Vienna": "Vienne",
  "city Yekaterinburg": "Iekaterinbourg",
  "city Yerevan": "Erevan"
};
var terms2 = {
  goalkeeper: "gardien",
  defender: "d\xE9fenseur",
  midfielder: "milieu",
  attacker: "attaquant",
  // Why a card was shown
  foul: "faute",
  argument: "contestation",
  dissent: "contestation",
  "time wasting": "perte de temps",
  "delay of game": "perte de temps",
  simulation: "simulation",
  diving: "simulation",
  handball: "main",
  "professional handball": "main volontaire",
  "off the ball foul": "faute loin du ballon",
  "serious foul": "faute grave",
  "professional foul last man": "faute du dernier d\xE9fenseur",
  "persistent fouling": "fautes r\xE9p\xE9t\xE9es",
  "persistent infringement": "fautes r\xE9p\xE9t\xE9es",
  "not retreating": "distance non respect\xE9e",
  "violent conduct": "comportement violent",
  "unsportsmanlike conduct": "comportement antisportif",
  "unsporting behaviour": "comportement antisportif",
  "dangerous play": "jeu dangereux",
  roughing: "jeu dur",
  holding: "accrochage",
  tripping: "croc-en-jambe",
  elbowing: "coup de coude",
  headbutt: "coup de t\xEAte",
  fighting: "bagarre",
  spitting: "crachat",
  "offensive language": "propos injurieux",
  "leaving field": "sortie du terrain sans permission",
  "entering field": "entr\xE9e sur le terrain sans permission",
  "excessive celebration": "c\xE9l\xE9bration excessive",
  // Video reviews
  "goal cancelled": "but refus\xE9",
  "goal disallowed": "but refus\xE9",
  "goal disallowed - offside": "but refus\xE9 pour hors-jeu",
  "goal disallowed - handball": "but refus\xE9 pour une main",
  "goal disallowed - foul": "but refus\xE9 pour une faute",
  "goal confirmed": "but confirm\xE9",
  "penalty confirmed": "penalty confirm\xE9",
  "penalty awarded": "penalty accord\xE9",
  "penalty cancelled": "penalty annul\xE9",
  "red card cancelled": "carton rouge annul\xE9",
  "card upgrade": "le carton devient rouge",
  // Why a player is out
  injury: "blessure",
  knock: "coup",
  illness: "maladie",
  flu: "grippe",
  virus: "virus",
  "health problems": "ennuis de sant\xE9",
  inactive: "inactif",
  rest: "repos",
  fitness: "forme physique",
  "lacking match fitness": "manque de rythme",
  "red card": "carton rouge",
  "yellow cards": "accumulation de cartons jaunes",
  suspended: "suspendu",
  suspension: "suspendu",
  "disciplinary reasons": "raisons disciplinaires",
  "coach's decision": "choix de l'entra\xEEneur",
  "personal reasons": "raisons personnelles",
  "international duty": "avec son \xE9quipe nationale",
  "national selection": "avec son \xE9quipe nationale",
  "off the roster": "hors du groupe",
  "transfer negotiations": "transfert en cours",
  "loan agreement": "clause de pr\xEAt",
  concussion: "commotion c\xE9r\xE9brale",
  wound: "plaie",
  surgery: "op\xE9ration",
  fracture: "fracture",
  hernia: "hernie",
  appendicitis: "appendicite",
  "muscle bruise": "contusion musculaire",
  "back bruise": "contusion au dos",
  "torn muscle": "d\xE9chirure musculaire",
  "muscle fatigue": "fatigue musculaire",
  "jumpers knee": "tendinite au genou",
  "knee injury - acl": "blessure au ligament crois\xE9",
  "broken leg": "fracture \xE0 la jambe",
  "broken foot": "fracture au pied",
  "broken ankle": "fracture \xE0 la cheville",
  "broken toe": "fracture \xE0 un orteil",
  "broken arm": "fracture au bras",
  "broken hand": "fracture \xE0 la main",
  "broken wrist": "fracture au poignet",
  "broken nose": "fracture du nez",
  "broken collarbone": "fracture de la clavicule",
  "broken ribs": "fracture aux c\xF4tes",
  "body muscle": "musculaire",
  "body knee": "au genou",
  "body thigh": "\xE0 la cuisse",
  "body ankle": "\xE0 la cheville",
  "body hamstring": "aux ischiojambiers",
  "body back": "au dos",
  "body calf": "au mollet",
  "body foot": "au pied",
  "body groin": "\xE0 l'aine",
  "body hip": "\xE0 la hanche",
  "body heel": "au talon",
  "body leg": "\xE0 la jambe",
  "body lower-body": "au bas du corps",
  "body upper-body": "au haut du corps",
  "body head": "\xE0 la t\xEAte",
  "body shoulder": "\xE0 l'\xE9paule",
  "body adductor": "aux adducteurs",
  "body abdominal": "abdominale",
  "body arm": "au bras",
  "body hand": "\xE0 la main",
  "body wrist": "au poignet",
  "body elbow": "au coude",
  "body finger": "\xE0 un doigt",
  "body toe": "\xE0 un orteil",
  "body rib": "aux c\xF4tes",
  "body neck": "au cou",
  "body eye": "\xE0 un \u0153il",
  "body nose": "au nez",
  "body shin": "au tibia",
  "body achilles": "au tendon d'Achille",
  "body achilles tendon": "au tendon d'Achille",
  "body ligament": "aux ligaments",
  "body cruciate ligament": "au ligament crois\xE9",
  "body meniscus": "au m\xE9nisque",
  "body tendon": "\xE0 un tendon",
  // Competitions in a player's record and among the honors, where the source gives a name and no number
  "world cup": "Coupe du monde",
  "fifa world cup": "Coupe du monde",
  "world cup - women": "Coupe du monde f\xE9minine",
  "world cup - u20": "Coupe du monde U20",
  "world cup - u17": "Coupe du monde U17",
  "fifa club world cup": "Coupe du monde des clubs",
  "fifa intercontinental cup": "Coupe intercontinentale",
  "euro championship": "Euro",
  "european championship": "Euro",
  "uefa european championship": "Euro",
  "euro championship - qualification": "Qualifications \xE0 l'Euro",
  "uefa u21 championship": "Euro U21",
  "uefa u19 championship": "Euro U19",
  "uefa u17 championship": "Euro U17",
  "uefa nations league": "Ligue des nations de l'UEFA",
  "uefa champions league": "Ligue des champions",
  "uefa europa league": "Ligue Europa",
  "uefa europa conference league": "Ligue Conf\xE9rence",
  "uefa conference league": "Ligue Conf\xE9rence",
  "uefa super cup": "Supercoupe de l'UEFA",
  "uefa champions league women": "Ligue des champions f\xE9minine",
  "copa america": "Copa Am\xE9rica",
  "conmebol copa america": "Copa Am\xE9rica",
  "africa cup of nations": "Coupe d'Afrique des nations",
  "caf africa cup of nations": "Coupe d'Afrique des nations",
  "arab club champions cup": "Coupe arabe des clubs champions",
  "asian cup": "Coupe d'Asie",
  "concacaf gold cup": "Gold Cup",
  "concacaf nations league": "Ligue des nations de la CONCACAF",
  "concacaf champions league": "Coupe des champions de la CONCACAF",
  "concacaf champions cup": "Coupe des champions de la CONCACAF",
  "canadian premier league": "Premi\xE8re Ligue canadienne",
  "canadian championship": "Championnat canadien",
  "conmebol libertadores": "Copa Libertadores",
  "conmebol sudamericana": "Copa Sudamericana",
  "conmebol recopa": "Recopa Sudamericana",
  "conmebol - uefa finalissima": "Finalissima",
  "conmebol/uefa finalissima": "Finalissima",
  "conmebol u20": "Championnat sud-am\xE9ricain U20",
  "conmebol u17": "Championnat sud-am\xE9ricain U17",
  "world cup - qualification concacaf": "Qualifications au Mondial",
  "world cup - qualification south america": "Qualifications au Mondial",
  "world cup - qualification europe": "Qualifications au Mondial",
  "world cup - qualification africa": "Qualifications au Mondial",
  "world cup - qualification asia": "Qualifications au Mondial",
  "olympics men": "Jeux olympiques",
  "olympics women": "Jeux olympiques",
  friendlies: "Matchs amicaux",
  "friendlies women": "Matchs amicaux",
  "friendlies clubs": "Matchs amicaux de clubs",
  "copa del rey": "Coupe du Roi",
  "coppa italia": "Coupe d'Italie",
  "dfb pokal": "Coupe d'Allemagne",
  "schweizer pokal": "Coupe de Suisse",
  "saudi league": "Saudi Pro League",
  other: "Autre",
  trophy: "Troph\xE9e"
};
var NAMES2 = { countries: countries2, teams: teams2, leagues: leagues2, zones: zones2, terms: terms2 };

// src/words/fr.ts
var phrases2 = {
  /* ---------- Around the app ---------- */
  "My Week": "Ma semaine",
  Tables: "Classements",
  News: "Nouvelles",
  Following: "Suivis",
  Apps: "Applis",
  Settings: "R\xE9glages",
  "Pitchside: your week in soccer": "Pitchside : votre semaine de soccer",
  "Main menu": "Menu principal",
  "Pitchside home": "Accueil de Pitchside",
  "Try again": "R\xE9essayer",
  "Can't reach the schedule right now. This is your week as you last saw it.": "Impossible de joindre le calendrier en ce moment. Voici votre semaine telle que vous l'avez vue la derni\xE8re fois.",
  "Can't load your games right now. Check your connection, then tap Refresh.": "Impossible de charger vos matchs en ce moment. V\xE9rifiez votre connexion, puis touchez Actualiser.",
  "Check your connection and try again.": "V\xE9rifiez votre connexion et r\xE9essayez.",
  "Loading\u2026": "Chargement\u2026",
  "Something went wrong here": "Quelque chose n'a pas march\xE9 ici",
  "Your teams and apps are safe. Try this page again, or go back to your week.": "Vos \xE9quipes et vos applis sont en s\xE9curit\xE9. R\xE9essayez cette page, ou revenez \xE0 votre semaine.",
  On: "Oui",
  Off: "Non",
  Add: "Ajouter",
  Added: "Ajout\xE9",
  Share: "Partager",
  Calendar: "Calendrier",
  All: "Tout",
  Hide: "Masquer",
  /* ---------- Days and times ---------- */
  Today: "Aujourd'hui",
  Tomorrow: "Demain",
  Yesterday: "Hier",
  Tonight: "Ce soir",
  today: "aujourd'hui",
  tomorrow: "demain",
  tonight: "ce soir",
  "on {weekday}": "{weekday}",
  "Starting now": "\xC7a commence",
  "In {n} min": "Dans {n} min",
  "In {n} hr": "Dans {n} h",
  "In {n} days": "Dans {n} jours",
  "just now": "\xE0 l'instant",
  "{n} min ago": "il y a {n} min",
  "{n} hr ago": "il y a {n} h",
  "{n} days ago": "il y a {n} jours",
  "{n}m": "{n} min",
  "{n}h": "{n} h",
  "{n}d": "{n} j",
  "{city} time": "heure de {city}",
  "{first} to {last}": "{first} \xE0 {last}",
  "{first} to {last}|days": "{first} au {last}",
  /* ---------- A game ---------- */
  Live: "En direct",
  live: "en direct",
  LIVE: "EN DIRECT",
  "LIVE|clock": "DIRECT",
  "Live now": "En direct",
  Played: "Jou\xE9",
  "Last result": "Dernier r\xE9sultat",
  "Next up": "Prochain match",
  Upcoming: "\xC0 venir",
  Final: "Final",
  Replay: "Reprise",
  Unknown: "Inconnu",
  FT: "Final",
  HT: "MT",
  AET: "A.P.",
  Pens: "T.A.B.",
  PENS: "TIRS AU BUT",
  BREAK: "PAUSE",
  "Full time": "Fin du match",
  "After extra time": "Apr\xE8s prolongation",
  "After penalties": "Apr\xE8s les tirs au but",
  Postponed: "Report\xE9",
  Cancelled: "Annul\xE9",
  Abandoned: "Arr\xEAt\xE9",
  "Time TBD": "Heure \xE0 venir",
  Home: "Domicile",
  Away: "Visiteurs",
  v: "c.",
  vs: "c.",
  Moved: "D\xE9plac\xE9",
  "Moved, was {time}": "D\xE9plac\xE9, c'\xE9tait \xE0 {time}",
  "Was {day} {time}": "C'\xE9tait {day} \xE0 {time}",
  "Must-watch": "\xC0 ne pas manquer",
  "Score hidden": "Score cach\xE9",
  "Save to catch up later": "Garder pour plus tard",
  "Remove from catch up later": "Ne plus garder pour plus tard",
  "Save for later and hide the score": "Garder pour plus tard et cacher le score",
  "Saved. The score stays hidden until you mark it watched": "Gard\xE9. Le score reste cach\xE9 jusqu'\xE0 ce que vous l'ayez regard\xE9",
  /* ---------- My Week ---------- */
  "Your week in soccer": "Votre semaine de soccer",
  "Kickoffs in {zone}": "\xC0 l'{zone}",
  "Show scores": "Voir les scores",
  "Hide scores": "Cacher les scores",
  "No games this week": "Aucun match cette semaine",
  "Nothing else this week": "Rien d'autre cette semaine",
  "Next: {game}, {day}, {competition}.": "Prochain : {game}, {day}, {competition}.",
  "Nothing you follow plays in the next seven days.": "Rien de ce que vous suivez ne joue dans les sept prochains jours.",
  "Since your last visit": "Depuis votre derni\xE8re visite",
  "Got it": "Compris",
  "{matchup} is postponed": "{matchup} est report\xE9",
  "{matchup} moved to {time} (was {before})": "{matchup} : maintenant \xE0 {time} (c'\xE9tait \xE0 {before})",
  "{matchup} moved to {day} at {time} (was {before})": "{matchup} : maintenant {day} \xE0 {time} (c'\xE9tait {before})",
  "{matchup} changed": "{matchup} a chang\xE9",
  "What you follow": "Ce que vous suivez",
  "You follow": "Vous suivez",
  "Next game for everything you follow": "Prochain match de tout ce que vous suivez",
  "Next {date}": "Le {date}",
  "No date yet": "Date \xE0 venir",
  "No game": "Aucun match",
  "Your week in numbers": "Votre semaine en chiffres",
  Games: "Matchs",
  Overlapping: "En m\xEAme temps",
  "{n} on {service}": "{n} sur {service}",
  "{n} need {service}": ["{n} demande {service}", "{n} demandent {service}"],
  "{n} with the channel not set yet": "{n} dont la cha\xEEne n'est pas encore connue",
  "{n} on one of two services": "{n} sur l'un de deux services",
  "{n} with no U.S. listing yet": "{n} sans diffuseur annonc\xE9 aux \xC9tats-Unis",
  "{n} not listed for {place} yet": "{n} sans diffuseur annonc\xE9 en {place}",
  "Share my week": "Partager ma semaine",
  "Share my week|button": "Partager ma semaine",
  "My apps": "Mes applis",
  "Catch up later": "\xC0 rattraper",
  "Watched it. Show the score": "Je l'ai vu. Montrer le score",
  "Who do you follow?": "Qui suivez-vous?",
  "Pick your clubs, countries or whole competitions, and their games fill this page.": "Choisissez vos clubs, vos pays ou des comp\xE9titions enti\xE8res, et leurs matchs remplissent cette page.",
  "Choose teams": "Choisir des \xE9quipes",
  "Loading the games\u2026": "Chargement des matchs\u2026",
  "This week or results": "Cette semaine ou les r\xE9sultats",
  "This week": "Cette semaine",
  Results: "R\xE9sultats",
  "Filter by competition": "Filtrer par comp\xE9tition",
  "No results in the last {n} days.": "Aucun r\xE9sultat dans les {n} derniers jours.",
  "No {competition} results in the last {n} days.": "Aucun r\xE9sultat dans les {n} derniers jours : {competition}.",
  "Results from the last {n} days.": "R\xE9sultats des {n} derniers jours.",
  "No games in the next seven days.": "Aucun match dans les sept prochains jours.",
  "No {competition} games in the next seven days.": "Aucun match dans les sept prochains jours : {competition}.",
  "Earlier this week": "Plus t\xF4t cette semaine",
  "Updated {ago}": "Mis \xE0 jour {ago}",
  "Updated {ago}, except a few games": "Mis \xE0 jour {ago}, sauf quelques matchs",
  "Saved {ago}": "Enregistr\xE9 {ago}",
  Refresh: "Actualiser",
  "Refreshing\u2026": "Actualisation\u2026",
  "Pitchside shows no video itself. Buttons open the app or channel.": "Pitchside ne montre aucune vid\xE9o. Les boutons ouvrent l'appli ou la cha\xEEne.",
  /* ---------- Where to watch ---------- */
  "Where to watch": "O\xF9 regarder",
  "In your apps": "Dans vos applis",
  "in your apps": "dans vos applis",
  "Not in your apps": "Pas dans vos applis",
  "not in your apps": "pas dans vos applis",
  "In your apps \xB7 {service}": "Dans vos applis \xB7 {service}",
  "Free on {service}": "Gratuit sur {service}",
  "Needs {service}": "Il faut {service}",
  "On {channel}": "Sur {channel}",
  Free: "Gratuit",
  free: "gratuit",
  "Always free": "Toujours gratuit",
  "Selected games": "Certains matchs",
  "With your {package}": "Avec votre {package}",
  Spanish: "Espagnol",
  "Spanish|audio": "en espagnol",
  "French|audio": "en fran\xE7ais",
  "Spanish-language.": "En espagnol.",
  "French-language.": "En fran\xE7ais.",
  "Commentary in English or Spanish.": "Commentaires en anglais ou en espagnol.",
  Commentary: "Langue des commentaires",
  "When a game comes in more than one language, this one goes first.": "Quand un match existe en plus d'une langue, celle-ci passe en premier.",
  "English|voice": "Anglais",
  "Spanish|voice": "Espagnol",
  "French|voice": "Fran\xE7ais",
  "Either|voice": "Peu importe",
  "{channel} (on {package})": "{channel} (sur {package})",
  "{channel} (with {package})": "{channel} (avec {package})",
  "{either} \xB7 not set yet": "{either} \xB7 \xE0 confirmer",
  "{either} (channel not set yet)": "{either} (cha\xEEne \xE0 confirmer)",
  "Usually on {service}": "D'habitude sur {service}",
  "{service} (not confirmed)": "{service} (\xE0 confirmer)",
  "Usually here. Not confirmed for this game.": "D'habitude ici. Pas confirm\xE9 pour ce match.",
  "{app} has every game of this competition.": "{app} a tous les matchs de cette comp\xE9tition.",
  "not confirmed yet": "pas encore confirm\xE9",
  "No U.S. listing yet": "Pas encore de diffuseur aux \xC9tats-Unis",
  "Not listed for Canada yet": "Pas encore de diffuseur au Canada",
  "Not listed for Mexico yet": "Pas encore de diffuseur au Mexique",
  "Find where to watch": "Trouver o\xF9 regarder",
  "Watch free on {service}": "Regarder gratuitement sur {service}",
  "Check {service}": "V\xE9rifier sur {service}",
  "See the options": "Voir les options",
  "Open in {service}": "Ouvrir dans {service}",
  "Open {service}": "Ouvrir {service}",
  "Search for it": "Le chercher",
  "{competition} where to watch": "{competition} o\xF9 regarder",
  "Shows some games of this competition. Not confirmed for this one.": "Montre certains matchs de cette comp\xE9tition. Pas confirm\xE9 pour celui-ci.",
  "No subscription needed.": "Aucun abonnement n\xE9cessaire.",
  "Included with {package}, which you marked as yours. Watch in the {app} app, signed in with {package}.": "Compris dans {package}, que vous avez indiqu\xE9 avoir. Regardez dans l'appli {app}, en vous connectant avec {package}.",
  "On {package}, which you marked as yours. We can't check your account.": "Sur {package}, que vous avez indiqu\xE9 avoir. Nous ne pouvons pas v\xE9rifier votre compte.",
  "On a service you marked as yours. We can't check your account.": "Sur un service que vous avez indiqu\xE9 avoir. Nous ne pouvons pas v\xE9rifier votre compte.",
  "A TV channel. Carried by {list}.": "Une cha\xEEne de t\xE9l\xE9. Offerte par {list}.",
  "Not in your apps. Also inside {list}.": "Pas dans vos applis. Aussi compris dans {list}.",
  "Named in the listing for this game. We don't know this outlet well enough to say what it costs.": "Nomm\xE9 dans la grille pour ce match. Nous ne connaissons pas assez ce diffuseur pour dire ce qu'il co\xFBte.",
  "A TV channel. Needs an antenna or a TV package.": "Une cha\xEEne de t\xE9l\xE9. Il faut une antenne ou un forfait t\xE9l\xE9.",
  "Not in your apps.": "Pas dans vos applis.",
  "No channel or app in {place} has been listed for this game yet.": "Aucune cha\xEEne ni appli n'a encore \xE9t\xE9 annonc\xE9e pour ce match en {place}.",
  "From the {who} schedule, read on {day}.": "D'apr\xE8s la grille de {who}, lue le {day}.",
  "From the {who} schedule.": "D'apr\xE8s la grille de {who}.",
  "Listed for this game.": "Annonc\xE9 pour ce match.",
  "These two share the competition in {place}, so check which one has this game.": "Ces deux-l\xE0 se partagent la comp\xE9tition en {place} : v\xE9rifiez lequel a ce match.",
  "Only some games of this competition are shown in {place}. Check whether this is one of them.": "Seuls certains matchs de cette comp\xE9tition sont diffus\xE9s en {place}. V\xE9rifiez si celui-ci en fait partie.",
  "There is no list of channels game by game here yet, so check before kickoff.": "Il n'y a pas encore de liste des cha\xEEnes match par match ici : v\xE9rifiez avant le coup d'envoi.",
  "The broadcaster has not said which of these gets this game yet. That usually comes about a week ahead.": "Le diffuseur n'a pas encore dit laquelle aura ce match. On le sait d'habitude environ une semaine avant.",
  "Only some games of this competition are shown in {place}, and this one is not listed yet.": "Seuls certains matchs de cette comp\xE9tition sont diffus\xE9s en {place}, et celui-ci n'est pas encore annonc\xE9.",
  "The listing for this game is not out yet.": "La grille pour ce match n'est pas encore sortie.",
  "No listing named a channel for this game.": "Aucune grille n'a nomm\xE9 de cha\xEEne pour ce match.",
  "{app} has this game whatever happens. The TV channel usually comes about a week ahead.": "{app} aura ce match dans tous les cas. La cha\xEEne de t\xE9l\xE9 est d'habitude annonc\xE9e environ une semaine avant.",
  "This competition's usual U.S. home.": "Le diffuseur habituel de cette comp\xE9tition aux \xC9tats-Unis.",
  "This competition's usual home in Canada.": "Le diffuseur habituel de cette comp\xE9tition au Canada.",
  "This competition's usual home in Mexico.": "Le diffuseur habituel de cette comp\xE9tition au Mexique.",
  "Channels in {place}, last checked {day}. Add what you have on <a>My apps</a> and every game says whether you can watch it.": "Cha\xEEnes en {place}, v\xE9rifi\xE9es le {day}. Ajoutez ce que vous avez dans <a>Mes applis</a>, et chaque match dira si vous pouvez le regarder.",
  /* ---------- The game's page ---------- */
  "Loading this game\u2026": "Chargement du match\u2026",
  "This game didn't load": "Ce match n'a pas charg\xE9",
  "Game not found": "Match introuvable",
  "That link doesn't point at a game we can find.": "Ce lien ne m\xE8ne \xE0 aucun match que nous connaissons.",
  "Back to My Week": "Retour \xE0 Ma semaine",
  "your teams' games, in your time zone, with where to watch.": "les matchs de vos \xE9quipes, \xE0 votre heure, avec o\xF9 les regarder.",
  "Get started": "Commencer",
  "Game details": "D\xE9tails du match",
  "Match|tab": "Match",
  "Watch|tab": "Regarder",
  "Lineups|tab": "Compos",
  "Table|tab": "Classement",
  "Find highlights on YouTube": "Trouver les faits saillants sur YouTube",
  "{matchup} highlights {date}": "{matchup} faits saillants {date}",
  "This is taking longer than usual.": "C'est plus long que d'habitude.",
  "This game is covered": "Ce match est cach\xE9",
  "You saved it to watch later. The score, goals and stats stay covered until then.": "Vous l'avez gard\xE9 pour plus tard. Le score, les buts et les statistiques restent cach\xE9s d'ici l\xE0.",
  "You have scores hidden. The goals, cards and stats would give this one away.": "Vos scores sont cach\xE9s. Les buts, les cartons et les statistiques trahiraient celui-ci.",
  "Show this game": "Montrer ce match",
  "Loading what happened\u2026": "Chargement du r\xE9sum\xE9\u2026",
  "Goals and stats didn't load. Check your connection and try again.": "Les buts et les statistiques n'ont pas charg\xE9. V\xE9rifiez votre connexion et r\xE9essayez.",
  "Nothing to report yet. Goals, cards and substitutions appear here as they happen.": "Rien \xE0 signaler pour l'instant. Les buts, les cartons et les changements apparaissent ici au fur et \xE0 mesure.",
  "There is no goal-by-goal record for this game. The big leagues have the most detail.": "Il n'y a pas de r\xE9sum\xE9 but par but pour ce match. Les grands championnats sont les plus d\xE9taill\xE9s.",
  "Refreshes every minute, and as soon as the score changes.": "Mis \xE0 jour chaque minute, et d\xE8s que le score change.",
  Events: "Faits du match",
  Stats: "Statistiques",
  Goal: "But",
  "Penalty goal": "But sur penalty",
  "Own goal": "But contre son camp",
  "Missed penalty": "Penalty rat\xE9",
  "Yellow card": "Carton jaune",
  "Red card": "Carton rouge",
  Substitution: "Changement",
  "Video review": "Arbitrage vid\xE9o",
  Event: "Fait",
  "for {player}": "pour {player}",
  "assist {player}": "passe de {player}",
  penalty: "penalty",
  "penalty missed": "penalty rat\xE9",
  "own goal": "contre son camp",
  Possession: "Possession",
  "Expected goals (xG)": "Buts attendus (xG)",
  Shots: "Tirs",
  "Shots on target": "Tirs cadr\xE9s",
  "Shots off target": "Tirs non cadr\xE9s",
  "Blocked shots": "Tirs bloqu\xE9s",
  "Shots from inside the box": "Tirs dans la surface",
  "Shots from outside the box": "Tirs hors de la surface",
  Corners: "Corners",
  Fouls: "Fautes",
  Offsides: "Hors-jeu",
  "Yellow cards": "Cartons jaunes",
  "Red cards": "Cartons rouges",
  Saves: "Arr\xEAts",
  "Goals prevented": "Buts \xE9vit\xE9s",
  Passes: "Passes",
  "Passes completed": "Passes r\xE9ussies",
  "Pass accuracy": "Pr\xE9cision des passes",
  "Free kicks": "Coups francs",
  Lineups: "Compositions",
  "Checking for lineups\u2026": "Recherche des compositions\u2026",
  "Not announced yet. Lineups usually appear about an hour before kickoff.": "Pas encore annonc\xE9es. Les compositions sortent d'habitude environ une heure avant le coup d'envoi.",
  "No lineups were published for this game.": "Aucune composition n'a \xE9t\xE9 publi\xE9e pour ce match.",
  "Formations are as published by the clubs. Smaller leagues may not have them.": "Les dispositifs sont ceux que publient les clubs. Les petits championnats n'en ont pas toujours.",
  "{n} of 11 named so far": "{n} joueurs sur 11 annonc\xE9s",
  "{n} named": "{n} annonc\xE9s",
  Pitch: "Terrain",
  List: "Liste",
  "Bench ({n})": "Banc ({n})",
  "Hide bench": "Masquer le banc",
  GK: "GAR",
  DEF: "D\xC9F",
  MID: "MIL",
  FWD: "ATT",
  "Add to your calendar": "Ajouter \xE0 votre calendrier",
  "Adds this one game, in your time zone, with where to watch in the notes. If the time moves, add it again.": "Ajoute ce seul match, \xE0 votre heure, avec o\xF9 le regarder dans les notes. Si l'heure change, ajoutez-le de nouveau.",
  "Add this game": "Ajouter ce match",
  "Or get <a>every game of your teams</a> in a calendar that keeps itself up to date.": "Ou ayez <a>tous les matchs de vos \xE9quipes</a> dans un calendrier qui se met \xE0 jour tout seul.",
  /* ---------- Tables ---------- */
  Table: "Classement",
  "Table and form": "Classement et forme",
  "Search a league, country or club": "Chercher un championnat, un pays ou un club",
  "Leagues and cups": "Championnats et coupes",
  "Looking through every league\u2026": "Recherche dans tous les championnats\u2026",
  "The full list of leagues needs a connection. Clubs saved on this phone can still be found.": "Il faut une connexion pour la liste compl\xE8te des championnats. Les clubs enregistr\xE9s sur ce t\xE9l\xE9phone restent trouvables.",
  "No table found for \u201C{words}\u201D. Try the league's name, or its country.": "Aucun classement trouv\xE9 pour \xAB {words} \xBB. Essayez le nom du championnat ou son pays.",
  "Choose a table": "Choisir un classement",
  "Loading the table\u2026": "Chargement du classement\u2026",
  "The table didn't load. Check your connection and try again.": "Le classement n'a pas charg\xE9. V\xE9rifiez votre connexion et r\xE9essayez.",
  "This competition has no table, or its first games haven't been played yet.": "Cette comp\xE9tition n'a pas de classement, ou ses premiers matchs n'ont pas encore \xE9t\xE9 jou\xE9s.",
  "{competition} has no table: either it is a knockout competition, or its first games haven't been played yet.": "Pas de classement pour cette comp\xE9tition ({competition}) : elle se joue par \xE9limination, ou ses premiers matchs n'ont pas encore eu lieu.",
  "The table is covered": "Le classement est cach\xE9",
  "Show the table": "Montrer le classement",
  "Points and recent form can give results away, and you have scores hidden.": "Les points et la forme r\xE9cente peuvent trahir un r\xE9sultat, et vos scores sont cach\xE9s.",
  "You saved this game for later. The table can give the result away.": "Vous avez gard\xE9 ce match pour plus tard. Le classement peut trahir le r\xE9sultat.",
  "You saved a {competition} game for later, and the table can give its result away.": "Vous avez gard\xE9 un match pour plus tard ({competition}), et le classement peut trahir son r\xE9sultat.",
  "{competition} table": "Classement : {competition}",
  "{season} table": "Classement {season}",
  "{season} season": "Saison {season}",
  "What the table shows": "Ce que montre le classement",
  "Full table": "Classement complet",
  "Last five": "Cinq derniers",
  "your clubs highlighted": "vos clubs en \xE9vidence",
  "Latest game on the right.": "Le dernier match est \xE0 droite.",
  "{season} season. Form reads left to right, latest game last. The table can take a few hours to catch up after the final whistle.": "Saison {season}. La forme se lit de gauche \xE0 droite, le dernier match \xE0 la fin. Le classement peut prendre quelques heures \xE0 se mettre \xE0 jour apr\xE8s le coup de sifflet final.",
  "{place} \xB7 {points} pts \xB7 {played} played": "{place} \xB7 {points} pts \xB7 {played} MJ",
  "Not in this table": "Pas dans ce classement",
  "What the colors mean": "Ce que veulent dire les couleurs",
  Position: "Rang",
  Club: "Club",
  "Games played": "Matchs jou\xE9s",
  "P|played": "MJ",
  Won: "Gagn\xE9s",
  "W|won": "V",
  Drawn: "Nuls",
  "D|drew": "N",
  Lost: "Perdus",
  "L|lost": "D",
  "Goal difference": "Diff\xE9rence de buts",
  GD: "DB",
  Points: "Points",
  Pts: "Pts",
  won: "gagn\xE9",
  drew: "nul",
  lost: "perdu",
  "Last {n} games, latest last: {results}": "Les {n} derniers matchs, le plus r\xE9cent \xE0 la fin : {results}",
  Relegation: "Rel\xE9gation",
  "Relegation group": "Groupe de rel\xE9gation",
  "Relegation playoff": "Barrage de rel\xE9gation",
  "Title group": "Groupe du titre",
  Promotion: "Promotion",
  "Promotion playoff": "Barrage de promotion",
  "Promotion playoffs": "Barrages de promotion",
  Playoffs: "S\xE9ries \xE9liminatoires",
  "Playoffs|Mexico": "Liguilla",
  "Wild card round": "Tour des quatri\xE8mes as",
  "Knockout playoffs": "Barrages",
  "Knockout stage": "Phase \xE0 \xE9limination directe",
  "Round of 32": "Seizi\xE8mes de finale",
  "Round of 16": "Huiti\xE8mes de finale",
  Quarterfinals: "Quarts de finale",
  Semifinals: "Demi-finales",
  "{competition} qualifying": "Qualifications : {competition}",
  "European qualifying": "Qualifications europ\xE9ennes",
  "European playoff": "Barrage europ\xE9en",
  "Champions League": "Ligue des champions",
  "Europa League": "Ligue Europa",
  "Conference League": "Ligue Conf\xE9rence",
  "Champions Cup": "Coupe des champions",
  "AFC Champions League": "Ligue des champions de l'AFC",
  "AFC Champions League Two": "Ligue des champions 2 de l'AFC",
  /* ---------- Following ---------- */
  Follow: "Suivre",
  "Following|state": "Suivi",
  "Follow all": "Tout suivre",
  "Unfollow {name}": "Ne plus suivre le {name}",
  "Tap to unfollow": "Touchez pour ne plus suivre",
  "Pick a club, a country or a competition to start your week.": "Choisissez un club, un pays ou une comp\xE9tition pour commencer votre semaine.",
  "Tap one to add or remove it.": "Touchez pour ajouter ou retirer.",
  "Search any club, country or league": "Chercher un club, un pays ou un championnat",
  Leagues: "Championnats",
  "All leagues": "Tous les championnats",
  Competitions: "Comp\xE9titions",
  Competition: "Comp\xE9tition",
  Players: "Joueurs",
  "National teams": "\xC9quipes nationales",
  Clubs: "Clubs",
  "Men's or women's national teams": "\xC9quipes nationales masculines ou f\xE9minines",
  Men: "Hommes",
  Women: "Femmes",
  "Follow a whole competition and every game in it lands in your week.": "Suivez une comp\xE9tition enti\xE8re, et tous ses matchs arrivent dans votre semaine.",
  Continental: "Continentales",
  "Women's soccer": "Soccer f\xE9minin",
  Cups: "Coupes",
  "Every game in a league": "Tous les matchs d'un championnat",
  "Country or league: Argentina, Saudi, Denmark\u2026": "Pays ou championnat : Argentine, Arabie, Danemark\u2026",
  "Search leagues": "Chercher des championnats",
  "Loading every league\u2026": "Chargement de tous les championnats\u2026",
  Found: "Trouv\xE9s",
  Popular: "Populaires",
  "No league found. Try the country's name.": "Aucun championnat trouv\xE9. Essayez le nom du pays.",
  "{n} leagues and cups, men's and women's. \u201CFollow all\u201D adds every game; \u201CClubs\u201D lets you pick teams.": "{n} championnats et coupes, masculins et f\xE9minins. \xAB Tout suivre \xBB ajoute tous les matchs; \xAB Clubs \xBB vous laisse choisir des \xE9quipes.",
  "Loading national teams\u2026": "Chargement des \xE9quipes nationales\u2026",
  "Loading clubs\u2026": "Chargement des clubs\u2026",
  "These are the clubs saved on this phone. The full list needs a connection.": "Voici les clubs enregistr\xE9s sur ce t\xE9l\xE9phone. Il faut une connexion pour la liste compl\xE8te.",
  "Nothing found for \u201C{words}\u201D. Try the city, the country or the full name.": "Rien trouv\xE9 pour \xAB {words} \xBB. Essayez la ville, le pays ou le nom complet.",
  "No clubs to show yet. Check your connection and try again.": "Aucun club \xE0 montrer pour l'instant. V\xE9rifiez votre connexion et r\xE9essayez.",
  "Up to {max} players. You'll get their season numbers, injury news and headlines. {n}/{max} so far.": "Jusqu'\xE0 {max} joueurs. Vous aurez leurs chiffres de la saison, leurs blessures et leurs nouvelles. {n}/{max} pour l'instant.",
  "Up to {max} players. You'll get their season numbers and injury news. {n}/{max} so far.": "Jusqu'\xE0 {max} joueurs. Vous aurez leurs chiffres de la saison et leurs blessures. {n}/{max} pour l'instant.",
  "That is the most Pitchside holds. Take one off the list to add another.": "C'est le maximum de Pitchside. Retirez-en un de la liste pour en ajouter un autre.",
  "You follow {n} players, the most Pitchside holds. Take one off <a>your list</a> to add this one.": "Vous suivez {n} joueurs, le maximum de Pitchside. Retirez-en un de <a>votre liste</a> pour ajouter celui-ci.",
  Full: "Complet",
  "Your players": "Vos joueurs",
  "Search a player (4+ letters)": "Chercher un joueur (4 lettres ou plus)",
  "Search players": "Chercher des joueurs",
  "Searching\u2026": "Recherche\u2026",
  "No player found. Try the full name.": "Aucun joueur trouv\xE9. Essayez le nom complet.",
  "From your clubs": "Dans vos clubs",
  Squad: "Effectif",
  "Loading squad\u2026": "Chargement de l'effectif\u2026",
  /* ---------- A player ---------- */
  "This player didn't load": "Ce joueur n'a pas charg\xE9",
  "Player not found": "Joueur introuvable",
  "That link doesn't point at a player we can find.": "Ce lien ne m\xE8ne \xE0 aucun joueur que nous connaissons.",
  "Back to Following": "Retour \xE0 Suivis",
  "age {n}": "{n} ans",
  Injured: "Bless\xE9",
  "Listed as injured.": "Sur la liste des bless\xE9s.",
  "Was doubtful for the {day} game{reason}.": "\xC9tait incertain pour le match du {day}{reason}.",
  "Doubtful for the {day} game{reason}.": "Incertain pour le match du {day}{reason}.",
  "Missed the {day} game{reason}.": "A rat\xE9 le match du {day}{reason}.",
  "Out of the {day} game{reason}.": "Absent pour le match du {day}{reason}.",
  Goals: "Buts",
  G: "B",
  Assists: "Passes d\xE9c.",
  A: "PD",
  Rating: "Note",
  Rtg: "Note",
  "{rating} avg": "moy. {rating}",
  "Average rating out of 10": "Note moyenne sur 10",
  Minutes: "Minutes",
  Min: "Min",
  "Per game": "Par match",
  Caps: "S\xE9lections",
  "No numbers yet": "Pas encore de chiffres",
  Season: "Saison",
  "Loading this season\u2026": "Chargement de cette saison\u2026",
  "This season's numbers didn't load": "Les chiffres de cette saison n'ont pas charg\xE9",
  "{season} season, club games only": "Saison {season}, matchs en club seulement",
  "No games on record for the {season} season.": "Aucun match enregistr\xE9 pour la saison {season}.",
  "By competition, {season}": "Par comp\xE9tition, {season}",
  "With the national team included": "En comptant l'\xE9quipe nationale",
  "In all": "En tout",
  "{n} of {shots} on target": "{shots}, dont {n} au but",
  Career: "Carri\xE8re",
  "Adding up {seasons}\u2026": "Addition de {seasons}\u2026",
  "career goals": "buts en carri\xE8re",
  "{club} club + {country} country": "{club} en club + {country} avec son pays",
  "Club career": "Carri\xE8re en club",
  "National team": "\xC9quipe nationale",
  "Games and goals: Wikipedia.": "Matchs et buts : Wikip\xE9dia.",
  "Games and goals: Wikipedia, updated {day}.": "Matchs et buts : Wikip\xE9dia, mis \xE0 jour le {day}.",
  "Every competition, senior national team only.": "Toutes les comp\xE9titions, \xE9quipe nationale A seulement.",
  "From our match data since {year} ({seasons}), competitive games only.": "D'apr\xE8s nos donn\xE9es depuis {year} ({seasons}), matchs officiels seulement.",
  Country: "Pays",
  "{year} to now": "{year} \xE0 aujourd'hui",
  Honors: "Palmar\xE8s",
  "And {n} more.": "Et {n} de plus.",
  "{team} next": "Prochains matchs : {team}",
  "In the news": "Dans les nouvelles",
  "No recent headlines mention {player}.": "Aucun titre r\xE9cent ne parle de {player}.",
  "They can give away a result you have hidden.": "Ils peuvent trahir un r\xE9sultat que vous avez cach\xE9.",
  "Season totals are shown even with scores hidden; they don't reveal any single result.": "Les totaux de la saison s'affichent m\xEAme quand les scores sont cach\xE9s; ils ne r\xE9v\xE8lent aucun r\xE9sultat en particulier.",
  /* ---------- News ---------- */
  "Your teams": "Vos \xE9quipes",
  "All soccer": "Tout le soccer",
  "Loading headlines\u2026": "Chargement des titres\u2026",
  "Headlines didn't load. Check your connection and try again.": "Les titres n'ont pas charg\xE9. V\xE9rifiez votre connexion et r\xE9essayez.",
  "Headlines are covered": "Les titres sont cach\xE9s",
  "You have scores hidden, and headlines give results away.": "Vos scores sont cach\xE9s, et les titres trahissent les r\xE9sultats.",
  "Show headlines": "Montrer les titres",
  "{n} headlines held back": ["{n} titre mis de c\xF4t\xE9", "{n} titres mis de c\xF4t\xE9"],
  "They name a club in a game you saved for later.": ["Il nomme un club d'un match que vous avez gard\xE9 pour plus tard.", "Ils nomment un club d'un match que vous avez gard\xE9 pour plus tard."],
  "Show them": ["Le montrer", "Les montrer"],
  "Nothing about your teams in the latest headlines. Try All soccer.": "Rien sur vos \xE9quipes dans les derniers titres. Essayez Tout le soccer.",
  "No headlines right now.": "Aucun titre en ce moment.",
  "Headlines and pictures from {sources}. Tapping opens the story on their site.": "Titres et images : {sources}. Touchez pour lire l'article sur leur site.",
  /* ---------- Tonight on your apps ---------- */
  "{day} on your apps": "{day} sur vos applis",
  "Tell it what you pay for, and it lists every game you can watch": "Dites ce que vous payez, et voyez tous les matchs que vous pouvez regarder",
  "Every game you can watch with what you have": "Tous les matchs que vous pouvez regarder avec ce que vous avez",
  "Nothing more today. See the days ahead": "Plus rien aujourd'hui. Voir les prochains jours",
  "{n} on now": "{n} en ce moment",
  "at {time}": "\xE0 {time}",
  "first at {time}": "le premier \xE0 {time}",
  "Every game you can watch with what you already have, whoever is playing.": "Tous les matchs que vous pouvez regarder avec ce que vous avez d\xE9j\xE0, peu importe qui joue.",
  Day: "Jour",
  Morning: "Matin",
  Afternoon: "Apr\xE8s-midi",
  Evening: "Soir\xE9e",
  "Tell Pitchside what you pay for": "Dites \xE0 Pitchside ce que vous payez",
  "Until then this page can only show the free games.": "D'ici l\xE0, cette page ne peut montrer que les matchs gratuits.",
  "Add my apps": "Ajouter mes applis",
  "These games didn't load": "Ces matchs n'ont pas charg\xE9",
  "Filter by app": "Filtrer par appli",
  "No free games {when}": "Aucun match gratuit {when}",
  "Nothing on your apps {when}": "Rien sur vos applis {when}",
  "Nothing more on your apps {when}": "Plus rien sur vos applis {when}",
  "{games} on other services, below.": "{games} sur d'autres services, plus bas.",
  "We know of no other games to watch then.": "Nous ne connaissons aucun autre match \xE0 regarder \xE0 ce moment-l\xE0.",
  "See tomorrow": "Voir demain",
  "See {weekday}": "Voir {weekday}",
  /* ---------- One app's games, and the free ones ---------- */
  "Free this weekend": "Gratuit cette fin de semaine",
  "Free this week": "Gratuit cette semaine",
  "{service} this weekend": "{service} cette fin de semaine",
  "{service} this week": "{service} cette semaine",
  "Games on free apps, and on broadcast TV you can get with an antenna.": "Les matchs sur les applis gratuites, et \xE0 la t\xE9l\xE9 qu'on capte avec une antenne.",
  "Every game on the channels that {service} carries.": "Tous les matchs des cha\xEEnes offertes par {service}.",
  "Every game {service} shows, whoever is playing.": "Tous les matchs que montre {service}, peu importe qui joue.",
  "Choose an app": "Choisir une appli",
  "Which days": "Quels jours",
  Weekend: "Fin de semaine",
  "7 days": "7 jours",
  "Nothing free that we know of": "Rien de gratuit \xE0 notre connaissance",
  "Nothing on {service} that we know of": "Rien sur {service} \xE0 notre connaissance",
  "Some games below could still land there.": "Certains matchs plus bas pourraient encore y arriver.",
  "Channels are often named only a few days before the game.": "Les cha\xEEnes sont souvent annonc\xE9es quelques jours seulement avant le match.",
  "See the next 7 days": "Voir les 7 prochains jours",
  "{service} may get these. The broadcaster decides about a week ahead.": "{service} pourrait avoir ceux-ci. Le diffuseur d\xE9cide environ une semaine avant.",
  "{service} shares this competition with another service, so check which one has the game.": "{service} partage cette comp\xE9tition avec un autre service : v\xE9rifiez lequel a le match.",
  "Maybe on {service}": "Peut-\xEAtre sur {service}",
  "Do you have {service}?": "Avez-vous {service}?",
  "Add it, and its games count as yours all over the app.": "Ajoutez-le, et ses matchs compteront comme les v\xF4tres dans toute l'appli.",
  Antenna: "Antenne",
  "Everything on {service} this week": "Tout sur {service} cette semaine",
  "Games anyone can watch": "Des matchs que tout le monde peut voir",
  /* ---------- Before a game ---------- */
  "Preview|tab": "Aper\xE7u",
  "Who is out": "Les absents",
  "Past meetings": "Duels pass\xE9s",
  "Checking who is out\u2026": "V\xE9rification des absents\u2026",
  "The list of injured players didn't load.": "La liste des bless\xE9s n'a pas charg\xE9.",
  "Nobody is on the list yet. Names come in the days before a game, and smaller competitions have no list.": "Personne sur la liste pour l'instant. Les noms arrivent dans les jours avant un match, et les petites comp\xE9titions n'ont pas de liste.",
  "Nobody was on the list for this game.": "Personne n'\xE9tait sur la liste pour ce match.",
  "The list fills up in the days before the game.": "La liste se remplit dans les jours avant le match.",
  "Nobody on the list": "Personne sur la liste",
  Out: "Absents",
  Doubtful: "Incertains",
  "Missed the last game": "Absents au dernier match",
  "Looking up past meetings\u2026": "Recherche des duels pass\xE9s\u2026",
  "Past meetings didn't load.": "Les duels pass\xE9s n'ont pas charg\xE9.",
  "We know of no earlier game between these two.": "Nous ne connaissons aucun match pass\xE9 entre ces deux \xE9quipes.",
  Draws: "Nuls",
  "Wins in the last {n} games": "Victoires dans les {n} derniers matchs",
  Show: "Montrer",
  "Show {n} more": "En montrer {n} de plus",
  "{team} on penalties": "{team} aux tirs au but",
  /* ---------- Worth your time? ---------- */
  "Worth my time?": "Est-ce que \xE7a vaut la peine?",
  "Having a look, without telling you\u2026": "On regarde, sans rien vous dire\u2026",
  "Yes. Don't miss this one.": "Oui. Ne ratez pas celui-ci.",
  "Yes, it's a good game.": "Oui, c'est un bon match.",
  "The highlights will do.": "Les faits saillants suffiront.",
  "Worked out from the goals and chances. It says nothing about the score.": "Calcul\xE9 d'apr\xE8s les buts et les occasions. \xC7a ne dit rien du score.",
  /* ---------- The card of a shared link ---------- */
  "See where to watch it": "Voir o\xF9 le regarder",
  "Open it to see the game in your own time zone.": "Ouvrez-le pour voir le match \xE0 votre heure.",
  /* ---------- The weekend as a picture ---------- */
  "My weekend in soccer": "Ma fin de semaine de soccer",
  "And {games} more": "Et {games} de plus",
  "A picture of your weekend": "Une image de votre fin de semaine",
  "Your games with their times and channels, ready for the group chat.": "Vos matchs avec leur heure et leur cha\xEEne, pr\xEAts pour la conversation de groupe.",
  "None of your teams plays this weekend. When one does, the picture appears here.": "Aucune de vos \xE9quipes ne joue cette fin de semaine. Quand l'une d'elles jouera, l'image appara\xEEtra ici.",
  "Drawing your weekend\u2026": "Dessin de votre fin de semaine\u2026",
  "Your weekend as a picture: {games}.": "Votre fin de semaine en image : {games}.",
  "Share the picture": "Partager l'image",
  "The whole week as text": "Toute la semaine en texte",
  /* ---------- Top scorers ---------- */
  "What to show": "Quoi montrer",
  Scorers: "Buteurs",
  "This list is covered": "Cette liste est cach\xE9e",
  "Goals and assists can give results away, and you have scores hidden.": "Les buts et les passes d\xE9cisives peuvent trahir un r\xE9sultat, et vos scores sont cach\xE9s.",
  "You saved a {competition} game for later, and this list can give its result away.": "Vous avez gard\xE9 un match pour plus tard ({competition}), et cette liste peut trahir son r\xE9sultat.",
  "Show the list": "Montrer la liste",
  "Loading the players\u2026": "Chargement des joueurs\u2026",
  "The list didn't load. Check your connection and try again.": "La liste n'a pas charg\xE9. V\xE9rifiez votre connexion et r\xE9essayez.",
  "There is no list for {competition}. Smaller competitions often have none.": "Pas de liste pour cette comp\xE9tition ({competition}). Les petites comp\xE9titions n'en ont souvent pas.",
  "{n} penalties": ["{n} penalty", "{n} penaltys"],
  "Updated through the day.": "Mis \xE0 jour au cours de la journ\xE9e.",
  /* ---------- Who shows what ---------- */
  "Who shows what": "Qui diffuse quoi",
  "Every league, in three countries": "Tous les championnats, dans trois pays",
  "Where each competition is shown this season. Tap a service to see its games this week.": "O\xF9 chaque comp\xE9tition est diffus\xE9e cette saison. Touchez un service pour voir ses matchs de la semaine.",
  "Where each competition is shown this season.": "O\xF9 chaque comp\xE9tition est diffus\xE9e cette saison.",
  "Search a competition or an app": "Chercher une comp\xE9tition ou une appli",
  "{clubs} at home": "{clubs} \xE0 domicile",
  "Every other club at home": "Tous les autres clubs \xE0 domicile",
  "Depends on the game. Each one names its channel.": "\xC7a d\xE9pend du match. Chacun nomme sa cha\xEEne.",
  "game by game": "match par match",
  "Some games:": "Certains matchs :",
  "Nothing here matches \u201C{words}\u201D.": "Rien ici ne correspond \xE0 \xAB {words} \xBB.",
  "Last checked on {day}. Rights change hands, and a competition nobody could be named for is left out.": "V\xE9rifi\xE9 le {day}. Les droits changent de mains, et une comp\xE9tition sans diffuseur connu n'est pas dans la liste.",
  "USA friendlies at home": "Matchs amicaux des \xC9tats-Unis \xE0 domicile",
  "Mexico's friendlies": "Matchs amicaux du Mexique",
  "Canada friendlies at home": "Matchs amicaux du Canada \xE0 domicile",
  "On other services": "Sur d'autres services",
  "{service} has {n}": "{service} en a {n}",
  "Channels come from each game's own listing, or from the competition's usual home when there is none yet. They can change, so check before kickoff.": "Les cha\xEEnes viennent de la grille de chaque match, ou du diffuseur habituel de la comp\xE9tition quand il n'y en a pas encore. Elles peuvent changer : v\xE9rifiez avant le coup d'envoi.",
  "Shown by who has each competition in {place}. Channels can change, so check before kickoff.": "D'apr\xE8s qui a chaque comp\xE9tition en {place}. Les cha\xEEnes peuvent changer : v\xE9rifiez avant le coup d'envoi.",
  /* ---------- My apps ---------- */
  "Add what you already pay for. Every game then says whether it is in your apps, free, or needs something else. This only labels games: we can't check your accounts, and the list never leaves this phone.": "Ajoutez ce que vous payez d\xE9j\xE0. Chaque match dira ensuite s'il est dans vos applis, gratuit, ou s'il demande autre chose. \xC7a ne fait qu'\xE9tiqueter les matchs : nous ne pouvons pas v\xE9rifier vos comptes, et la liste ne quitte jamais ce t\xE9l\xE9phone.",
  "Where you watch": "O\xF9 vous regardez",
  "{country} is new here. The app knows who shows each competition, and the channel of each game in {competitions} once it is announced.": "{country} : c'est nouveau ici. L'appli sait qui diffuse chaque comp\xE9tition, et la cha\xEEne de chaque match pour {competitions} d\xE8s qu'elle est annonc\xE9e.",
  "Streaming apps": "Applis de diffusion",
  "TV packages": "Forfaits t\xE9l\xE9",
  "One package covers every channel it carries, so a game on {channels} shows as yours. Packages change their channels now and then, so check yours if a game looks wrong.": "Un forfait couvre toutes ses cha\xEEnes : un match sur {channels} s'affiche donc comme le v\xF4tre. Les forfaits changent de cha\xEEnes \xE0 l'occasion; v\xE9rifiez le v\xF4tre si un match vous semble mal indiqu\xE9.",
  "Free, no subscription needed": "Gratuit, sans abonnement",
  "Single TV channels": "Cha\xEEnes de t\xE9l\xE9 \xE0 l'unit\xE9",
  "{n} added": "Vous en avez {n}",
  "For an antenna, or a channel you get some other way": "Pour une antenne, ou une cha\xEEne que vous recevez autrement",
  "Each game shows its own channel once one is announced.": "Chaque match montre sa propre cha\xEEne d\xE8s qu'elle est annonc\xE9e.",
  "Until then you see where that competition is usually shown in {place} in the {season} season, last checked on {day}.": "D'ici l\xE0, vous voyez o\xF9 cette comp\xE9tition est d'habitude diffus\xE9e en {place} pour la saison {season}, v\xE9rifi\xE9 le {day}.",
  "Each game shows where that competition is usually shown in {place} in the {season} season, last checked on {day}.": "Chaque match montre o\xF9 cette comp\xE9tition est d'habitude diffus\xE9e en {place} pour la saison {season}, v\xE9rifi\xE9 le {day}.",
  /* ---------- Sharing ---------- */
  "Share this game": "Partager ce match",
  "Sends a card with kickoff, where to watch and your call to any chat. The link shows the game in your friend's time zone, no app needed.": "Envoie une carte avec l'heure, o\xF9 regarder et votre pronostic dans n'importe quelle conversation. Le lien montre le match \xE0 l'heure de votre ami, sans appli.",
  "Add my call": "Ajouter mon pronostic",
  "Your score prediction, kept on this phone.": "Votre pronostic, gard\xE9 sur ce t\xE9l\xE9phone.",
  "Your call was {score}.": "Votre pronostic \xE9tait {score}.",
  "My call": "Mon pronostic",
  "My call: {score}": "Mon pronostic : {score}",
  "Lock it": "Confirmer",
  Update: "Modifier",
  "Locked: {score}.": "Confirm\xE9 : {score}.",
  "{team}: one goal less": "{team} : un but de moins",
  "{team}: one goal more": "{team} : un but de plus",
  "Preview of the card you will share": "Aper\xE7u de la carte que vous partagerez",
  "Preparing\u2026": "Pr\xE9paration\u2026",
  "Copied. Paste it into any chat.": "Copi\xE9. Collez-le dans n'importe quelle conversation.",
  "Sharing was cancelled.": "Le partage a \xE9t\xE9 annul\xE9.",
  "See it in your own time zone: {link}": "Voyez-le \xE0 votre heure : {link}",
  "Shows in your time zone at the link": "\xC0 votre heure au bout du lien",
  "Your games as plain text, ready for a message or an email. Times are in your time zone.": "Vos matchs en texte simple, pr\xEAts pour un message ou un courriel. Les heures sont dans votre fuseau.",
  "Say which games are in my apps": "Dire quels matchs sont dans mes applis",
  "Turn off when your friend has different apps.": "\xC0 d\xE9sactiver si votre ami a d'autres applis.",
  "Copy text": "Copier le texte",
  Copied: "Copi\xE9",
  "Not copied. Select the text": "Pas copi\xE9. S\xE9lectionnez le texte",
  "This week's games": "Les matchs de la semaine",
  "Your week as text": "Votre semaine en texte",
  "Loading your week\u2026": "Chargement de votre semaine\u2026",
  "No scores are included, so nothing is given away.": "Aucun score n'est inclus : rien n'est trahi.",
  "My games this week, {range} (kickoffs in {zone})": "Mes matchs de la semaine, {range} ({zone})",
  "None of my teams plays in the next seven days.": "Aucune de mes \xE9quipes ne joue dans les sept prochains jours.",
  "Watch: {channel}": "O\xF9 : {channel}",
  "Channels can change, so check before kickoff.": "Les cha\xEEnes peuvent changer : v\xE9rifiez avant le coup d'envoi.",
  "Make your own list: {link}": "Faites votre propre liste : {link}",
  /* ---------- Calendar ---------- */
  "Your games in your calendar": "Vos matchs dans votre calendrier",
  "Add it once and it keeps itself up to date": "Ajoutez-le une fois, et il se met \xE0 jour tout seul",
  "Pick your clubs, countries or whole competitions first. Their games are what goes in.": "Choisissez d'abord vos clubs, vos pays ou des comp\xE9titions enti\xE8res. Ce sont leurs matchs qui y vont.",
  "Add it once. Every game of the {things} you follow shows up for the rest of the season, with where to watch. When a kickoff moves or a channel is announced, your calendar changes by itself.": "Ajoutez-le une fois. Tous les matchs de ce que vous suivez ({things}) apparaissent pour le reste de la saison, avec o\xF9 les regarder. Quand une heure change ou qu'une cha\xEEne est annonc\xE9e, votre calendrier se corrige tout seul.",
  "Add to {calendar}": "Ajouter \xE0 {calendar}",
  "Apple Calendar": "Calendrier Apple",
  "Google Calendar": "Google Agenda",
  "Copy the address (Outlook and others)": "Copier l'adresse (Outlook et autres)",
  "Copied. In your calendar, look for \u201Cadd by URL\u201D or \u201Csubscribe from web\u201D, and paste it there.": "Copi\xE9e. Dans votre calendrier, cherchez \xAB ajouter par URL \xBB ou \xAB s'abonner \xE0 partir du web \xBB, et collez-la l\xE0.",
  "Copying did not work. Press and hold the address below to select it.": "La copie n'a pas march\xE9. Gardez le doigt sur l'adresse ci-dessous pour la s\xE9lectionner.",
  "Calendar address": "Adresse du calendrier",
  "You changed who you follow or where you watch": "Vous avez chang\xE9 ce que vous suivez ou l'endroit o\xF9 vous regardez",
  "The calendar you added still has the old list. Add it again here, then delete the old \u201CPitchside\u201D calendar.": "Le calendrier que vous avez ajout\xE9 a encore l'ancienne liste. Ajoutez-le de nouveau ici, puis supprimez l'ancien calendrier \xAB Pitchside \xBB.",
  "One calendar holds {max} teams and competitions, so {n} of yours are not in it.": "Un calendrier contient {max} \xE9quipes et comp\xE9titions : {n} des v\xF4tres n'y sont pas.",
  "Good to know": "Bon \xE0 savoir",
  "Your calendar app decides how often it looks for changes: an iPhone a few times a day, Google about once a day.": "Votre calendrier d\xE9cide \xE0 quelle fr\xE9quence il cherche les changements : un iPhone, quelques fois par jour; Google, environ une fois par jour.",
  "Scores are never included, and games do not mark you as busy.": "Les scores n'y sont jamais, et les matchs ne vous affichent pas comme occup\xE9.",
  "The address holds the teams and competitions you follow and your country. It has no name in it and nothing about the apps you pay for.": "L'adresse contient les \xE9quipes et les comp\xE9titions que vous suivez, et votre pays. Elle ne contient ni nom, ni rien sur les applis que vous payez.",
  "Just this week, once": "Seulement cette semaine, une fois",
  "A file with the games still to come this week. It does not update itself.": "Un fichier avec les matchs qui restent cette semaine. Il ne se met pas \xE0 jour.",
  "Download {games}": "T\xE9l\xE9charger {games}",
  "No games left this week": "Plus de matchs cette semaine",
  "This calendar follows kickoff and channel changes by itself.": "Ce calendrier suit tout seul les changements d'heure et de cha\xEEne.",
  "Channels and kickoffs can change. Check before the game.": "Les cha\xEEnes et les heures peuvent changer. V\xE9rifiez avant le match.",
  "time to be confirmed": "heure \xE0 confirmer",
  /* ---------- Games that overlap ---------- */
  Overlaps: "En m\xEAme temps",
  "Games that overlap": "Matchs en m\xEAme temps",
  "Games you follow that are on at the same time. We suggest one to watch live and the rest to catch up on.": "Des matchs que vous suivez et qui se jouent en m\xEAme temps. Nous en sugg\xE9rons un \xE0 regarder en direct, et le reste \xE0 rattraper.",
  "Nothing overlaps this week": "Rien en m\xEAme temps cette semaine",
  "When two of your games are on at the same time, they show up here.": "Quand deux de vos matchs se jouent en m\xEAme temps, ils apparaissent ici.",
  "{n} games at once": "{n} matchs en m\xEAme temps",
  "Watch live": "Regarder en direct",
  "And {n} more, all on My Week.": "Et {n} de plus, tous dans Ma semaine.",
  "Two of your teams": "Deux de vos \xE9quipes",
  "Starts first": "Commence en premier",
  /* ---------- Welcome ---------- */
  "Step {n} of 2": "\xC9tape {n} de 2",
  "Pick any clubs, countries and competitions, as many as you like. You get every game they play, in your time zone, and where to watch it.": "Choisissez des clubs, des pays et des comp\xE9titions, autant que vous voulez. Vous aurez tous leurs matchs, \xE0 votre heure, avec o\xF9 les regarder.",
  "Pick at least one": "Choisissez-en au moins un",
  "Continue ({n} picked)": "Continuer ({n})",
  "Which apps do you pay for?": "Quelles sont vos applis?",
  "Where do you watch?": "O\xF9 regardez-vous?",
  "Tap what you already have, including any TV package. Every game then says whether it is in your apps, free, or needs something else. This never leaves your phone.": "Touchez ce que vous avez d\xE9j\xE0, y compris un forfait t\xE9l\xE9. Chaque match dira ensuite s'il est dans vos applis, gratuit, ou s'il demande autre chose. \xC7a ne quitte jamais votre t\xE9l\xE9phone.",
  "Skip for now": "Passer pour l'instant",
  "Build my week": "Pr\xE9parer ma semaine",
  "Back to teams": "Retour aux \xE9quipes",
  /* ---------- The widget on the Home Screen ---------- */
  "Your next games": "Vos prochains matchs",
  "Channel not set yet": "Cha\xEEne \xE0 confirmer",
  "No games in the next two weeks": "Aucun match dans les deux prochaines semaines",
  "Pick your teams in Pitchside": "Choisissez vos \xE9quipes dans Pitchside",
  /* ---------- Settings ---------- */
  Language: "Langue",
  "The same as your phone, or the one you pick.": "Celle de votre t\xE9l\xE9phone, ou celle que vous choisissez.",
  "Match phone": "Comme le t\xE9l\xE9phone",
  Alerts: "Alertes",
  "Kickoff alerts": "Alertes de coup d'envoi",
  "{n} minutes before each of your games, with where to watch.": "{n} minutes avant chacun de vos matchs, avec o\xF9 regarder.",
  "If a kickoff moves while the app is closed, the alert moves with it and you are told.": "Si l'heure d'un match change pendant que l'appli est ferm\xE9e, l'alerte suit et vous \xEAtes averti.",
  "Open the app every few days so moved kickoffs are picked up.": "Ouvrez l'appli tous les quelques jours pour qu'elle voie les changements d'heure.",
  "Kickoffs last checked {ago}.": "Heures v\xE9rifi\xE9es {ago}.",
  "Notifications are off for Pitchside in your phone settings.": "Les notifications de Pitchside sont d\xE9sactiv\xE9es dans les r\xE9glages de votre t\xE9l\xE9phone.",
  "Open settings": "Ouvrir les r\xE9glages",
  "Your phone asks you first. No question on the screen? Close Pitchside, open it again and tap once more.": "Votre t\xE9l\xE9phone vous demande d'abord votre accord. La question n'appara\xEEt pas? Fermez Pitchside, rouvrez l'appli et touchez encore une fois.",
  Viewing: "Affichage",
  "Channels are different in each country. Pick yours, then check your apps.": "Les cha\xEEnes changent d'un pays \xE0 l'autre. Choisissez le v\xF4tre, puis v\xE9rifiez vos applis.",
  "United States": "\xC9tats-Unis",
  "United States|button": "\xC9.-U.",
  Canada: "Canada",
  Mexico: "Mexique",
  "the U.S.": "les \xC9tats-Unis",
  "Time zone": "Fuseau horaire",
  "Kickoffs follow your phone, wherever you are. Pick a place to see every game in its time instead.": "Les heures suivent votre t\xE9l\xE9phone, o\xF9 que vous soyez. Choisissez un endroit pour voir tous les matchs \xE0 son heure.",
  "Match phone ({city})": "Comme le t\xE9l\xE9phone ({city})",
  "It is {weekday} {time} in {city}.": "Heure \xE0 {city} : {weekday} {time}.",
  Appearance: "Apparence",
  "Light, dark for night games, or the same as your phone.": "Clair, sombre pour les matchs de soir, ou comme votre t\xE9l\xE9phone.",
  Light: "Clair",
  Dark: "Sombre",
  "Scores, tables and headlines stay covered until you ask to see them.": "Les scores, les classements et les titres restent cach\xE9s jusqu'\xE0 ce que vous demandiez \xE0 les voir.",
  "Scores and tables stay covered until you ask to see them.": "Les scores et les classements restent cach\xE9s jusqu'\xE0 ce que vous demandiez \xE0 les voir.",
  Pictures: "Images",
  "Club crests, player photos and news pictures. Off shows text badges only.": "\xC9cussons des clubs, photos des joueurs et images des nouvelles. D\xE9sactiv\xE9, on ne voit que des lettres.",
  "Club crests. Off shows text badges only.": "\xC9cussons des clubs. D\xE9sactiv\xE9, on ne voit que des lettres.",
  "Your teams and apps": "Vos \xE9quipes et vos applis",
  "Move to another phone": "Passer \xE0 un autre t\xE9l\xE9phone",
  "No account needed. Copy this code, open Pitchside on the other phone, and paste it there under this same heading.": "Aucun compte n\xE9cessaire. Copiez ce code, ouvrez Pitchside sur l'autre t\xE9l\xE9phone, et collez-le l\xE0 sous ce m\xEAme titre.",
  "Copy my code": "Copier mon code",
  "Paste a code here": "Collez un code ici",
  Restore: "Restaurer",
  "Copied: {things}. Paste it into Settings on your other phone.": "Copi\xE9 : {things}. Collez-le dans les R\xE9glages de votre autre t\xE9l\xE9phone.",
  "Copying did not work. Press and hold the code to select it.": "La copie n'a pas march\xE9. Gardez le doigt sur le code pour le s\xE9lectionner.",
  "That code did not work. Check that all of it was copied.": "Ce code n'a pas march\xE9. V\xE9rifiez qu'il a \xE9t\xE9 copi\xE9 en entier.",
  "Done. This phone now has {things}.": "C'est fait. Ce t\xE9l\xE9phone a maintenant {things}.",
  "Your privacy": "Votre vie priv\xE9e",
  "There is no account. Your teams, players, apps and settings are saved on this phone.": "Il n'y a pas de compte. Vos \xE9quipes, vos joueurs, vos applis et vos r\xE9glages sont enregistr\xE9s sur ce t\xE9l\xE9phone.",
  "To fetch your games, the app sends our server the teams, players and competitions you follow, never your name. The list of apps you pay for never leaves this phone. If you add the calendar, your calendar app asks our server for the same teams and competitions.": "Pour aller chercher vos matchs, l'appli envoie \xE0 notre serveur les \xE9quipes, les joueurs et les comp\xE9titions que vous suivez, jamais votre nom. La liste des applis que vous payez ne quitte jamais ce t\xE9l\xE9phone. Si vous ajoutez le calendrier, votre appli de calendrier demande \xE0 notre serveur les m\xEAmes \xE9quipes et comp\xE9titions.",
  "Pictures load straight from API-Football and the news sites, so those sites can see that a phone asked for one. Turn Pictures off above to stop that.": "Les images viennent directement d'API-Football et des sites de nouvelles : ces sites peuvent donc voir qu'un t\xE9l\xE9phone en a demand\xE9 une. D\xE9sactivez les Images plus haut pour l'emp\xEAcher.",
  "Pictures load straight from API-Football, so it can see that a phone asked for one. Turn Pictures off above to stop that.": "Les images viennent directement d'API-Football : il peut donc voir qu'un t\xE9l\xE9phone en a demand\xE9 une. D\xE9sactivez les Images plus haut pour l'emp\xEAcher.",
  About: "\xC0 propos",
  "Every game your teams play this week, in your time zone, and where to watch it in the U.S., Canada and Mexico.": "Tous les matchs de vos \xE9quipes cette semaine, \xE0 votre heure, et o\xF9 les regarder aux \xC9tats-Unis, au Canada et au Mexique.",
  "Schedules, scores, lineups and tables come from API-Football.": "Les calendriers, les scores, les compositions et les classements viennent d'API-Football.",
  "Pitchside shows no video itself. Buttons open the app or channel. It is not connected with any league, club or broadcaster. Club crests and player pictures belong to their owners and are shown only to tell teams and players apart.": "Pitchside ne montre aucune vid\xE9o. Les boutons ouvrent l'appli ou la cha\xEEne. Il n'est li\xE9 \xE0 aucun championnat, club ou diffuseur. Les \xE9cussons des clubs et les photos des joueurs appartiennent \xE0 leurs propri\xE9taires et ne servent qu'\xE0 distinguer les \xE9quipes et les joueurs.",
  Feedback: "Commentaires et id\xE9es",
  "Send feedback": "Nous \xE9crire",
  "What I was doing:": "Ce que je faisais :",
  "What I expected:": "Ce que j'attendais :",
  "What happened:": "Ce qui est arriv\xE9 :",
  "Start over": "Recommencer \xE0 z\xE9ro",
  "Erase my data on this phone": "Effacer mes donn\xE9es de ce t\xE9l\xE9phone",
  "This removes your teams, players, apps and saved games from this phone. It cannot be undone.": "Ceci retire de ce t\xE9l\xE9phone vos \xE9quipes, vos joueurs, vos applis et vos matchs gard\xE9s. On ne peut pas revenir en arri\xE8re.",
  "Yes, erase everything": "Oui, tout effacer",
  "Keep it": "Garder",
  /* ---------- Alerts on the phone ---------- */
  "{home} vs {away} in {minutes} min": "{home} c. {away} dans {minutes} min",
  "Check where to watch": "V\xE9rifiez o\xF9 regarder",
  "Kickoff moved": "Changement d'heure",
  "{matchup} is now {now}. It was {was}.": "{matchup} : maintenant {now}. C'\xE9tait {was}.",
  "15 minutes before your teams play": "15 minutes avant que vos \xE9quipes jouent",
  "Goal for {team}": "But pour le {team}",
  "Own goal by {player}, {minute}": "But contre son camp de {player}, {minute}",
  "{player}, {minute}, from the penalty spot": "{player}, {minute}, sur penalty",
  "No goal": "But refus\xE9",
  "The goal for {team} does not count. {score}.": "Le but du {team} ne compte pas. {score}.",
  "Red card for {team}": "Carton rouge pour le {team}",
  "Half-time": "Mi-temps",
  "After extra time.": "Apr\xE8s prolongation.",
  "Penalties: {n}\u2013{m} to {team}.": "Tirs au but : {n}\u2013{m} pour le {team}.",
  "Lineups are out": "Les compositions sont sorties",
  "Kickoff in {n} minutes.": ["Coup d'envoi dans {n} minute.", "Coup d'envoi dans {n} minutes."],
  "The moment it counts, with the scorer and the app the game is on.": "D\xE8s qu'il compte, avec le buteur et l'appli qui a le match.",
  "Who has to go, and the score.": "Qui doit sortir, et le score.",
  "Half-time and full time": "Mi-temps et fin du match",
  "The score at the break and at the end.": "Le score \xE0 la pause et \xE0 la fin.",
  "When both teams are named, about an hour before kickoff.": "Quand les deux \xE9quipes sont annonc\xE9es, environ une heure avant le coup d'envoi.",
  "While your teams play. Games you saved for later stay quiet.": "Pendant que vos \xE9quipes jouent. Rien sur les matchs que vous avez gard\xE9s pour plus tard.",
  "You hide scores, so only the lineups ring.": "Vos scores sont cach\xE9s : seules les compositions sonnent.",
  "For these, our server keeps the address Apple gave this phone and the teams you follow, and nothing else. Switch them all off and it forgets both.": "Pour ces alertes, notre serveur garde l'adresse qu'Apple a donn\xE9e \xE0 ce t\xE9l\xE9phone et les \xE9quipes que vous suivez, rien d'autre. D\xE9sactivez-les toutes, et il oublie les deux.",
  "Show the score on your lock screen": "Montrer le score sur l'\xE9cran verrouill\xE9",
  "On your lock screen. Tap to take it off": "Sur votre \xE9cran verrouill\xE9. Touchez pour l'enlever",
  "Your iPhone does not let Pitchside show it. Look in Settings, Pitchside, Live Activities.": "Votre iPhone ne laisse pas Pitchside le montrer. Regardez dans R\xE9glages, Pitchside, Activit\xE9s en direct.",
  "May be out of date": "Peut ne pas \xEAtre \xE0 jour",
  Break: "Pause",
  Penalties: "Tirs au but",
  Stopped: "Arr\xEAt\xE9",
  /* ---------- Services: names ---------- */
  "Cable or satellite TV": "T\xE9l\xE9 par c\xE2ble ou satellite",
  Cable: "le c\xE2ble",
  "DAZN+ (with Fubo Sports)": "DAZN+ (avec Fubo Sports)",
  "Sky Sports (Sky or izzi)": "Sky Sports (Sky ou izzi)",
  "Pay TV (izzi, Totalplay, Megacable\u2026)": "T\xE9l\xE9 payante (izzi, Totalplay, Megacable\u2026)",
  "Pay TV": "T\xE9l\xE9 payante",
  /* ---------- The evening before an early game ---------- */
  "Early games": "Matchs matinaux",
  "A note at 8 in the evening when one of your games starts before 11 the next morning.": "Un mot \xE0 20 h quand un de vos matchs commence avant 11 h le lendemain.",
  "Early game tomorrow": "Match matinal demain",
  "Early games tomorrow": "Matchs matinaux demain",
  "{time}: {matchup}. {where}.": "{time} : {matchup}. {where}.",
  "Say \u201CWhat soccer is on tonight with Pitchside?\u201D and Siri reads out your games, their time and the app.": "Dites \xAB Quel soccer y a-t-il ce soir avec Pitchside? \xBB, et Siri lit vos matchs, leur heure et l'appli.",
  "Plus {n} more that morning.": "Et {n} de plus ce matin-l\xE0.",
  /* ---------- Women's World Cup ---------- */
  "Women's World Cup 2027": "Coupe du monde f\xE9minine 2027",
  "Groups, bracket and every kickoff in your time": "Les groupes, le tableau et tous les matchs \xE0 votre heure",
  "Brazil, June 24 to July 25. Kickoffs in {zone}.": "Br\xE9sil, du 24 juin au 25 juillet, \xE0 l'{zone}.",
  "days to go until {game}": ["jour avant {game}", "jours avant {game}"],
  "It is on now.": "C'est commenc\xE9.",
  "In {place}, every game is on {service}.": "En {place}, tous les matchs sont sur {service}.",
  "In {place}, nobody has been named to show it yet.": "En {place}, aucun diffuseur n'a encore \xE9t\xE9 annonc\xE9.",
  "Follow every game": "Suivre tous les matchs",
  "You follow all of it": "Vous suivez tout",
  "All 32 teams": "Les 32 \xE9quipes",
  "And after the groups": "Et apr\xE8s les groupes",
  "First in the group": "Premi\xE8res du groupe",
  "Second in the group": "Deuxi\xE8mes du groupe",
  "Against the first in Group {group}.": "Contre les premi\xE8res du groupe {group}.",
  "Against the second in Group {group}.": "Contre les deuxi\xE8mes du groupe {group}.",
  Groups: "Groupes",
  Schedule: "Calendrier",
  Bracket: "Tableau",
  "Group {group}": "Groupe {group}",
  "First in Group {group}": "Premi\xE8res du groupe {group}",
  "Second in Group {group}": "Deuxi\xE8mes du groupe {group}",
  "Winner of game {n}": "Gagnantes du match {n}",
  "Loser of game {n}": "Perdantes du match {n}",
  "Game {n}": "Match {n}",
  Semifinal: "Demi-finale",
  "Third place": "Troisi\xE8me place",
  "Final|round": "Finale",
  "First half of the bracket": "Premi\xE8re moiti\xE9 du tableau",
  "Second half of the bracket": "Deuxi\xE8me moiti\xE9 du tableau",
  "Hours and cities from the schedule FIFA confirmed on December 11, 2026. Three places are decided in the play-offs of February 2027.": "Heures et villes d'apr\xE8s le calendrier confirm\xE9 par la FIFA le 11 d\xE9cembre 2026. Trois places se jouent dans les barrages de f\xE9vrier 2027.",
  /* ---------- I have two hours ---------- */
  "I have one hour": "J'ai une heure",
  "I have two hours": "J'ai deux heures",
  "I have three hours": "J'ai trois heures",
  "1 hour": "1 heure",
  "2 hours": "2 heures",
  "3 hours": "3 heures",
  "The best game for the time you have": "Le meilleur match pour le temps que vous avez",
  "The best game for the time you have, on what you already pay for. Your teams come first.": "Le meilleur match pour le temps que vous avez, sur ce que vous payez d\xE9j\xE0. Vos \xE9quipes passent en premier.",
  "How long you have": "Combien de temps vous avez",
  Starting: "\xC0 partir de",
  Now: "Maintenant",
  "The whole game fits. It ends about {time}.": "Vous verrez le match entier. Il finit vers {time}.",
  "Already on.": "D\xE9j\xE0 commenc\xE9.",
  "It starts before you are free.": "Il commence avant que vous soyez libre.",
  "You would come in at about minute {n}.": "Vous arriveriez vers la {n}e minute.",
  "You would see the second half.": "Vous verriez la deuxi\xE8me mi-temps.",
  "You would see the first half.": "Vous verriez la premi\xE8re mi-temps.",
  "You would see it until about minute {n}.": "Vous le verriez jusque vers la {n}e minute.",
  "You saved this one. Start it now and it ends about {time}.": "Vous avez gard\xE9 celui-ci. Commencez-le maintenant, et il finit vers {time}.",
  "You saved this one. Start it then and it ends about {time}.": "Vous avez gard\xE9 celui-ci. Commencez-le \xE0 ce moment-l\xE0, et il finit vers {time}.",
  "You saved this one.": "Vous avez gard\xE9 celui-ci.",
  "Your team": "Votre \xE9quipe",
  "The best-known sides": "Les \xE9quipes les plus connues",
  "Nothing fits": "Rien \xE0 ce moment-l\xE0",
  "The next game on what you have is {game}, {when}.": "Le prochain match sur ce que vous avez : {game}, {when}.",
  "There is no game on what you have in that time. Save games for later, and they will show up here.": "Aucun match sur ce que vous avez pendant ce temps. Gardez des matchs pour plus tard, et ils appara\xEEtront ici.",
  "Watch this": "Regardez ceci",
  "Or one of these": "Ou l'un de ceux-ci",
  "Every game on your apps": "Tous les matchs sur vos applis",
  "{game} ends about {time}. Start the next one then, from the beginning, where your app keeps the whole game.": "{game} finit vers {time}. Commencez le suivant \xE0 ce moment-l\xE0, depuis le d\xE9but, si votre appli garde le match entier.",
  "Save it for later, score hidden": "Le garder pour plus tard, score cach\xE9",
  "Save the {n} for later, scores hidden": "Garder les {n} pour plus tard, scores cach\xE9s",
  "Saved for later. Its score stays hidden until you have watched it.": "Gard\xE9 pour plus tard. Son score reste cach\xE9 jusqu'\xE0 ce que vous l'ayez regard\xE9.",
  "Saved for later. Their scores stay hidden until you have watched them.": "Gard\xE9s pour plus tard. Leurs scores restent cach\xE9s jusqu'\xE0 ce que vous les ayez regard\xE9s.",
  /* ---------- Why a game matters ---------- */
  "First against second, level on points.": "Le premier contre le deuxi\xE8me, \xE0 \xE9galit\xE9 de points.",
  "First against second, one point apart.": "Le premier contre le deuxi\xE8me, un point d'\xE9cart.",
  "First against second, {n} points apart.": "Le premier contre le deuxi\xE8me, {n} points d'\xE9cart.",
  "As it stands, a win takes {team} to the top of the table.": "Dans l'\xE9tat actuel, une victoire met le {team} en t\xEAte du classement.",
  "As it stands, a win brings {team} level with {leader} at the top.": "Dans l'\xE9tat actuel, une victoire met le {team} \xE0 \xE9galit\xE9 avec le {leader} en t\xEAte.",
  "As it stands, a win puts {team} {n} points clear at the top.": "Dans l'\xE9tat actuel, une victoire donne {n} points d'avance en t\xEAte au {team}.",
  "As it stands, a win lifts {team} out of the relegation places.": "Dans l'\xE9tat actuel, une victoire sort le {team} de la zone de rel\xE9gation.",
  "As it stands, a win takes {team} into the promotion places.": "Dans l'\xE9tat actuel, une victoire place le {team} parmi les \xE9quipes promues.",
  "As it stands, a win takes {team} into the places for the {competition}.": "Dans l'\xE9tat actuel, une victoire met le {team} en position de jouer la {competition}.",
  "{team} have won their last five league games.": "{team} a gagn\xE9 ses cinq derniers matchs de championnat.",
  "{team} are without a win in their last five league games.": "{team} n'a pas gagn\xE9 ses cinq derniers matchs de championnat.",
  "{first} against {second}, level on points.": "Le {first} contre le {second}, \xE0 \xE9galit\xE9 de points.",
  "{first} against {second}, one point apart.": "Le {first} contre le {second}, un point d'\xE9cart.",
  "{first} against {second}, {n} points apart.": "Le {first} contre le {second}, {n} points d'\xE9cart.",
  "{team} are {place}, {other} {second}.": "Au classement : {team} {place}, {other} {second}.",
  "The final. The winner takes the trophy.": "La finale. Le gagnant emporte le troph\xE9e.",
  "The game for third place.": "Le match pour la troisi\xE8me place.",
  "A place in the final is at stake.": "Une place en finale est en jeu.",
  "A place in the semifinals is at stake.": "Une place en demi-finale est en jeu.",
  "A place in the quarterfinals is at stake.": "Une place en quart de finale est en jeu.",
  "A place in the round of 16 is at stake.": "Une place en huiti\xE8me de finale est en jeu.",
  "A place in the next round is at stake.": "Une place au prochain tour est en jeu.",
  "A London derby": "Un derby de Londres",
  "The North London derby": "Le derby du nord de Londres",
  "The Merseyside derby": "Le derby de la Mersey",
  "The Manchester derby": "Le derby de Manchester",
  "The North West derby": "Le derby du Nord-Ouest",
  "The Tyne-Wear derby": "Le derby de Tyne-Wear",
  "The M23 derby": "Le derby de la M23",
  "The West London derby": "Le derby de l'ouest de Londres",
  "El Cl\xE1sico": "El Cl\xE1sico",
  "The Madrid derby": "Le derby de Madrid",
  "The Seville derby": "Le derby de S\xE9ville",
  "The Basque derby": "Le derby basque",
  "The Barcelona derby": "Le derby de Barcelone",
  "The Valencia derby": "Le derby de Valence",
  "The Galician derby": "Le derby de Galice",
  "The Milan derby": "Le derby de Milan",
  "The Rome derby": "Le derby de Rome",
  "The Turin derby": "Le derby de Turin",
  "The Derby d'Italia": "Le Derby d'Italia",
  "Der Klassiker": "Der Klassiker",
  "The Ruhr derby": "Le derby de la Ruhr",
  "The Rhine derby": "Le derby du Rhin",
  "The northern derby": "Le derby du Nord",
  "Le Classique": "Le Classique",
  "The Paris derby": "Le derby de Paris",
  "The Rh\xF4ne derby": "Le derby rh\xF4nalpin",
  "The C\xF4te d\u2019Azur derby": "Le derby de la C\xF4te d\u2019Azur",
  "O Cl\xE1ssico": "O Cl\xE1ssico",
  "The Lisbon derby": "Le derby de Lisbonne",
  "De Klassieker": "De Klassieker",
  "The Old Firm derby": "Le Old Firm",
  "The Edinburgh derby": "Le derby d'\xC9dimbourg",
  "The Intercontinental derby": "Le derby intercontinental",
  "An Istanbul derby": "Un derby d'Istanbul",
  "The Cl\xE1sico Nacional": "Le Cl\xE1sico Nacional",
  "The Cl\xE1sico Regio": "Le Cl\xE1sico Regio",
  "The Cl\xE1sico Joven": "Le Cl\xE1sico Joven",
  "The Cl\xE1sico Capitalino": "Le Cl\xE1sico Capitalino",
  "The Cl\xE1sico Tapat\xEDo": "Le Cl\xE1sico Tapat\xEDo",
  "El Tr\xE1fico": "El Tr\xE1fico",
  "The Hudson River derby": "Le derby de l'Hudson",
  "The Florida derby": "Le derby de la Floride",
  "The Texas derby": "Le derby du Texas",
  "The California Cl\xE1sico": "Le California Cl\xE1sico",
  "The Hell Is Real derby": "Le derby Hell Is Real",
  "The Canadian Classique": "Le Classique canadien",
  "A Cascadia derby": "Un derby de Cascadie",
  "The Supercl\xE1sico": "Le Supercl\xE1sico",
  "The Avellaneda derby": "Le derby d'Avellaneda",
  "The Fla-Flu": "Le Fla-Flu",
  "The Derby Paulista": "Le Derby Paulista",
  "The Grenal": "Le Grenal",
  /* ---------- My soccer bill ---------- */
  "My soccer bill": "Ma facture de soccer",
  "What each app costs, and which you could pause": "Ce que co\xFBte chaque appli, et laquelle vous pourriez suspendre",
  "What your apps have for you in the next {n} days, what each one costs, and which you could pause.": "Ce que vos applis ont pour vous dans les {n} prochains jours, ce que chacune co\xFBte, et laquelle vous pourriez suspendre.",
  "Pick your clubs, countries or whole competitions first. The bill is made from their games.": "Choisissez d'abord vos clubs, vos pays ou des comp\xE9titions enti\xE8res. La facture se fait \xE0 partir de leurs matchs.",
  "Price varies": "Prix variable",
  "{plan}: {price} a month": "{plan} : {price} par mois",
  "{price} a month": "{price} par mois",
  "a month, for {n} services": ["par mois, pour {n} service", "par mois, pour {n} services"],
  "and {services}, whose price varies": "et {services}, dont le prix varie",
  "What you follow has {n} games in those days:": ["D'ici l\xE0, {n} match de ce que vous suivez :", "D'ici l\xE0, {n} matchs de ce que vous suivez :"],
  "What you follow has no games in those days.": "D'ici l\xE0, ce que vous suivez n'a aucun match.",
  "{n} on what you have": "{n} sur ce que vous avez",
  "{n} free": "{n} \xE0 voir gratuitement",
  "{n} need another app or channel": ["{n} demande une autre appli ou cha\xEEne", "{n} demandent une autre appli ou cha\xEEne"],
  "{n} not listed yet": "{n} sans diffuseur annonc\xE9",
  "Then this page says which of them you need next month.": "Cette page dira ensuite lesquelles il vous faut le mois prochain.",
  "What you have": "Ce que vous avez",
  "Worth keeping": "\xC0 garder",
  "Not sure yet": "Pas encore s\xFBr",
  "Could pause": "\xC0 suspendre peut-\xEAtre",
  "{n} games of yours, and nothing else you have shows them.": ["{n} match \xE0 vous, et rien d'autre de ce que vous avez ne le montre.", "{n} matchs \xE0 vous, et rien d'autre de ce que vous avez ne les montre."],
  "{games} of yours, {only} of them only here.": "{games} \xE0 vous, dont {only} seulement ici.",
  "{n} more could land here once their channels are set.": ["{n} de plus pourrait arriver ici quand sa cha\xEEne sera connue.", "{n} de plus pourraient arriver ici quand leurs cha\xEEnes seront connues."],
  "Nothing for certain yet.": "Rien de s\xFBr pour l'instant.",
  "Its one game is on something else of yours too.": "Son seul match est aussi sur autre chose que vous avez.",
  "Its {n} games are on something else of yours too.": "Ses {n} matchs sont aussi sur autre chose que vous avez.",
  "Its one game is on something else of yours too, so next month you could do without it.": "Son seul match est aussi sur autre chose que vous avez : le mois prochain, vous pourriez vous en passer.",
  "Its {n} games are on something else of yours too, so next month you could do without it.": "Ses {n} matchs sont aussi sur autre chose que vous avez : le mois prochain, vous pourriez vous en passer.",
  "Nothing of yours until {day}. You could pause it until then.": "Rien \xE0 vous avant le {day}. Vous pourriez la suspendre d'ici l\xE0.",
  "Nothing of yours in the schedule yet. You could pause it for now.": "Rien \xE0 vous au calendrier pour l'instant. Vous pourriez la suspendre en attendant.",
  "See the game": "Voir le match",
  "See the {n} games": "Voir les {n} matchs",
  "Nothing of yours next month, and the next {competition} season is not in the schedule yet. You could pause it until it starts.": "Rien \xE0 vous le mois prochain, et la prochaine saison ({competition}) n'est pas encore au calendrier. Vous pourriez la suspendre jusqu'\xE0 son d\xE9but.",
  "Best value to add": "Le meilleur ajout pour le prix",
  "{n} more games": ["{n} match de plus", "{n} matchs de plus"],
  "The cheapest way to have it all": "La fa\xE7on la moins ch\xE8re de tout avoir",
  "{price} a month, for the one game that costs money.": "{price} par mois, pour le seul match payant.",
  "{price} a month, for all {n} games that cost money, whichever channel gets them.": "{price} par mois, pour les {n} matchs payants, peu importe la cha\xEEne qui les aura.",
  "Left out: {n} games on {services}, whose price varies.": ["Sans compter {n} match sur {services}, dont le prix varie.", "Sans compter {n} matchs sur {services}, dont le prix varie."],
  "Prices are for the cheapest monthly plan with live soccer, as of {day}. Tax may be added. Check with the service before you change anything.": "Prix du forfait mensuel le moins cher avec du soccer en direct, en date du {day}. Des taxes peuvent s'ajouter. V\xE9rifiez aupr\xE8s du service avant de changer quoi que ce soit.",
  /* ---------- Where our data comes from ---------- */
  "Where our data comes from": "D'o\xF9 viennent nos donn\xE9es",
  "The weekly test of our channels": "Le test hebdomadaire de nos cha\xEEnes",
  "{right} of {asked}": "{right} sur {asked}",
  "channels right in the last test, {day}": "cha\xEEnes exactes au dernier test, {day}",
  "Every week we ask the app where the games ahead are on, and compare its answers with what {broadcasters} publish themselves.": "Chaque semaine, nous demandons \xE0 l'appli o\xF9 passent les prochains matchs, et nous comparons ses r\xE9ponses avec ce que publient {broadcasters}.",
  "{competition} in {place}": "{competition} en {place}",
  "Channels": "Cha\xEEnes",
  "The channels ESPN lists for each game, NBC Sports' own schedule for the Premier League, beIN SPORTS' own TV guide, and what Telemundo and TelevisaUnivision announce.": "Les cha\xEEnes qu'ESPN indique pour chaque match, la grille de NBC Sports pour la Premier League, l'horaire t\xE9l\xE9 de beIN SPORTS, et ce qu'annoncent Telemundo et TelevisaUnivision.",
  "TSN's own schedules, and what the other broadcasters announce.": "Les grilles de TSN, et ce qu'annoncent les autres diffuseurs.",
  "What the clubs and broadcasters announce. Each Liga MX club sells its own home games.": "Ce qu'annoncent les clubs et les diffuseurs. Chaque club de la Liga MX vend ses propres matchs \xE0 domicile.",
  "Who has each competition we read ourselves, last on {day}.": "Qui a chaque comp\xE9tition, nous le lisons nous-m\xEAmes, la derni\xE8re fois le {day}.",
  "Games, scores and tables": "Matchs, scores et classements",
  "Kickoffs, scores, lineups, statistics, injuries, tables and top scorers come from API-Football. A game that moves is moved here within minutes of their list.": "Les heures, les scores, les compositions, les statistiques, les blessures, les classements et les buteurs viennent d'API-Football. Un match d\xE9plac\xE9 l'est ici quelques minutes apr\xE8s leur liste.",
  "News and players": "Nouvelles et joueurs",
  "Headlines come from BBC Sport and Sky Sports, in Spanish from AS and ESPN Deportes, and in French from La Presse, RDS and RMC Sport. Tap one to read the story on their own site.": "Les titres viennent de La Presse, RDS et RMC Sport; en anglais, de BBC Sport et Sky Sports; en espagnol, de AS et ESPN Deportes. Touchez-en un pour lire l'article sur leur site.",
  "Career totals come from Wikipedia, whose readers keep them up to date.": "Les totaux en carri\xE8re viennent de Wikip\xE9dia, que ses lecteurs tiennent \xE0 jour.",
  "Crests, pictures and letters": "\xC9cussons, images et lettres",
  "Club crests and player pictures belong to their owners and are shown only to tell teams and players apart. Pitchside is not connected with any league, club or broadcaster.": "Les \xE9cussons des clubs et les photos des joueurs appartiennent \xE0 leurs propri\xE9taires et ne servent qu'\xE0 distinguer les \xE9quipes et les joueurs. Pitchside n'est li\xE9 \xE0 aucun championnat, club ou diffuseur.",
  "Names and letters": "Noms et lettres",
  "Club names and crests belong to their owners and are shown only to tell teams apart. Pitchside is not connected with any league, club or broadcaster.": "Les noms et les \xE9cussons des clubs appartiennent \xE0 leurs propri\xE9taires et ne servent qu'\xE0 distinguer les \xE9quipes. Pitchside n'est li\xE9 \xE0 aucun championnat, club ou diffuseur.",
  "Club names belong to their owners and are used only to tell teams apart. Pitchside is not connected with any league, club or broadcaster.": "Les noms des clubs appartiennent \xE0 leurs propri\xE9taires et ne servent qu'\xE0 distinguer les \xE9quipes. Pitchside n'est li\xE9 \xE0 aucun championnat, club ou diffuseur.",
  "The letters are Barlow Condensed and IBM Plex, both under the SIL Open Font License.": "Les caract\xE8res sont Barlow Condensed et IBM Plex, tous deux sous la licence SIL Open Font.",
  /* ---------- The version for the stores, shown on the website ---------- */
  Preview: "Aper\xE7u",
  "Store version: without News and player photos.": "Version pour les boutiques : sans les nouvelles ni les photos des joueurs.",
  "Store version: without News, player photos and club crests.": "Version pour les boutiques : sans les nouvelles, ni les photos des joueurs, ni les \xE9cussons.",
  "Back to the full app": "Retour \xE0 l'appli compl\xE8te",
  /* ---------- Pages for search engines (src/server/guide.ts). In Spanish the clocks are Mexico City's and New York's ---------- */
  "Eastern: New York, Toronto": "Est : Montr\xE9al, Toronto, New York",
  "Pacific: Los Angeles, Vancouver": "Pacifique : Vancouver, Los Angeles",
  "Atlantic: Halifax, Moncton": "Atlantique : Moncton, Halifax",
  "Central: Chicago, Winnipeg": "Centre : Winnipeg, Chicago",
  "Mountain: Denver, Calgary": "Rocheuses : Calgary, Denver",
  "Mexico City": "Mexico",
  "Soccer on TV today": "Soccer \xE0 la t\xE9l\xE9 aujourd'hui",
  "Soccer on TV today, {day}": "Soccer \xE0 la t\xE9l\xE9 aujourd'hui, {day}",
  "Soccer on TV, {day}": "Soccer \xE0 la t\xE9l\xE9, {day}",
  "{games} on {day}, each with its kickoff and its channel in the U.S., Canada and Mexico: {some}.": "{games} le {day}, chacun avec son heure et sa cha\xEEne au Canada, aux \xC9tats-Unis et au Mexique : {some}.",
  "{games} on {day}, each with its channel in the U.S., Canada and Mexico.": "{games} le {day}, chacun avec sa cha\xEEne au Canada, aux \xC9tats-Unis et au Mexique.",
  "No games on {day} in the competitions Pitchside follows.": "Aucun match le {day} dans les comp\xE9titions que suit Pitchside.",
  Days: "Jours",
  "See only your teams, on your clock": "Voir seulement vos \xE9quipes, \xE0 votre heure",
  "A subscription service.": "Un service par abonnement.",
  "Also inside {list}.": "Aussi compris dans {list}.",
  "One of these. The broadcaster has not said which yet.": "L'une de celles-ci. Le diffuseur n'a pas encore dit laquelle.",
  "In {place} it is on {channels}.": "En {place}, c'est sur {channels}.",
  "In {place}: {channels}.": "En {place} : {channels}.",
  "No channel has been named in {place} yet.": "Aucune cha\xEEne n'a encore \xE9t\xE9 annonc\xE9e en {place}.",
  "Round {n}": "Journ\xE9e {n}",
  "{matchup} was due on {day}: {status}.": "{matchup} \xE9tait pr\xE9vu le {day} : {status}.",
  "{matchup} was played on {day}. Pitchside has the lineups, the goals and the table.": "{matchup} s'est jou\xE9 le {day}. Pitchside a les compositions, les buts et le classement.",
  "{matchup} is planned for {day}. The time is not set yet.": "{matchup} est pr\xE9vu le {day}. L'heure n'est pas encore fix\xE9e.",
  "{matchup} kicks off on {day} at {time} Eastern ({other} Pacific).": "{matchup} commence le {day} \xE0 {time}, heure de l'Est ({other}, heure de l'Atlantique).",
  "{time} Eastern \xB7 {other} Pacific": "{time} (Est) \xB7 {other} (Atlantique)",
  "Where you are": "L\xE0 o\xF9 vous \xEAtes",
  "Prices are for the cheapest monthly plan with live soccer, as of {day}. Tax may be added.": "Prix du forfait mensuel le moins cher avec du soccer en direct, en date du {day}. Des taxes peuvent s'ajouter.",
  "Kickoff time": "Heure du coup d'envoi",
  "Your clock": "Votre heure",
  "Open this game in Pitchside": "Ouvrir ce match dans Pitchside",
  "Pitchside shows every game of your teams, on your clock, and which of your apps has it.": "Pitchside montre tous les matchs de vos \xE9quipes, \xE0 votre heure, et laquelle de vos applis les a.",
  "More games that day": "Autres matchs ce jour-l\xE0",
  "{matchup}: TV channel and time, {day}": "{matchup} : cha\xEEne et heure, {day}",
  "This game is not in our schedule": "Ce match n'est pas dans notre calendrier",
  "It may have been called off, or the address may have a mistake.": "Il a peut-\xEAtre \xE9t\xE9 annul\xE9, ou l'adresse contient une erreur.",
  "Pitchside never shows the games itself and is not connected with any league, club or broadcaster.": "Pitchside ne montre jamais les matchs et n'est li\xE9 \xE0 aucun championnat, club ou diffuseur.",
  /* ---------- Services: the U.S. ---------- */
  "About half of Premier League games live, plus every game shown on NBC, but not those on USA Network. In Spanish: every Serie A and Bundesliga game, and Chivas, Tigres and Ju\xE1rez at home.": "Environ la moiti\xE9 des matchs de la Premier League en direct, plus tous ceux de NBC, mais pas ceux de USA Network. En espagnol : tous les matchs de la Serie A et de la Bundesliga, et ceux de Chivas, Tigres et Ju\xE1rez \xE0 domicile.",
  "Champions League, Europa League, Serie A, the Carabao Cup, England's Women's Super League and the Concacaf Champions Cup.": "Ligue des champions, Ligue Europa, Serie A, Carabao Cup, Women's Super League d'Angleterre et Coupe des champions de la Concacaf.",
  "La Liga, Eredivisie, the FA Cup and Copa del Rey, in the ESPN app.": "La Liga, Eredivisie, FA Cup et Coupe du Roi, dans l'appli ESPN.",
  "Everything in ESPN+, plus games on ESPN, ESPN2, ESPN Deportes and ABC, in the ESPN app.": "Tout ce qu'il y a sur ESPN+, plus les matchs d'ESPN, ESPN2, ESPN Deportes et ABC, dans l'appli ESPN.",
  "Every MLS game and the Leagues Cup, included with a standard Apple TV subscription.": "Tous les matchs de la MLS et la Leagues Cup, compris dans l'abonnement Apple TV de base.",
  "Every game on FOX, FS1, FS2 and FOX Deportes: national-team tournaments, European qualifiers, the Concacaf Nations League and selected Saudi Pro League games.": "Tous les matchs de FOX, FS1, FS2 et FOX Deportes : tournois d'\xE9quipes nationales, qualifications europ\xE9ennes, Ligue des nations de la Concacaf et certains matchs de la Saudi Pro League.",
  "U.S. national team games shown on TNT, TBS and truTV.": "Les matchs des \xE9quipes nationales des \xC9tats-Unis diffus\xE9s sur TNT, TBS et truTV.",
  "In Spanish: most Liga MX games of fourteen clubs, Copa Libertadores from 2027, and games shown on Univision and UniM\xE1s. Some are only on the TUDN channel.": "En espagnol : la plupart des matchs de quatorze clubs de la Liga MX, la Copa Libertadores \xE0 partir de 2027, et les matchs d'Univision et d'UniM\xE1s. Certains ne passent que sur la cha\xEEne TUDN.",
  "FIFA Club World Cup and selected Champions League games.": "La Coupe du monde des clubs de la FIFA et certains matchs de la Ligue des champions.",
  "The TV channel, in English and in Spanish: the big games of Ligue 1, Portugal's league and the Turkish S\xFCper Lig. Also inside Fubo and Fanatiz.": "La cha\xEEne de t\xE9l\xE9, en anglais et en espagnol : les grands matchs de la Ligue 1, du championnat du Portugal et de la S\xFCper Lig de Turquie. Aussi comprise dans Fubo et Fanatiz.",
  "beIN's app: every game of Ligue 1, Portugal's league and the Turkish S\xFCper Lig, also those that are not on TV. Included with the beIN SPORTS channel.": "L'appli de beIN : tous les matchs de la Ligue 1, du championnat du Portugal et de la S\xFCper Lig de Turquie, m\xEAme ceux qui ne passent pas \xE0 la t\xE9l\xE9. Comprise avec la cha\xEEne beIN SPORTS.",
  "Argentina's and Brazil's leagues, and the beIN SPORTS channels.": "Les championnats d'Argentine et du Br\xE9sil, et les cha\xEEnes beIN SPORTS.",
  "Friday NWSL games, and a few others a season. Shown on a game when it is listed there.": "Les matchs du vendredi de la NWSL, et quelques autres par saison. Affich\xE9 sur un match quand il y est annonc\xE9.",
  "The Women's World Cup, June 24 to July 25, 2027.": "La Coupe du monde f\xE9minine, du 24 juin au 25 juillet 2027.",
  "Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels, TNT, Telemundo and Univision.": "Offre NBC, USA Network, CBS, FOX, FS1, les cha\xEEnes ESPN, TNT, Telemundo et Univision.",
  "Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels, TNT, Telemundo and Univision. Includes ESPN+.": "Offre NBC, USA Network, CBS, FOX, FS1, les cha\xEEnes ESPN, TNT, Telemundo et Univision. Comprend ESPN+.",
  "Carries NBC, CBS, FOX, FS1, the ESPN channels, Telemundo and beIN SPORTS. No USA Network and no TNT.": "Offre NBC, CBS, FOX, FS1, les cha\xEEnes ESPN, Telemundo et beIN SPORTS. Sans USA Network ni TNT.",
  "Carries USA Network, FS1, TNT and TBS. NBC and FOX only in some cities.": "Offre USA Network, FS1, TNT et TBS. NBC et FOX seulement dans certaines villes.",
  "Carries ESPN, ESPN2, TNT and TBS.": "Offre ESPN, ESPN2, TNT et TBS.",
  "Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels and TNT.": "Offre NBC, USA Network, CBS, FOX, FS1, les cha\xEEnes ESPN et TNT.",
  "A regular TV package with the main broadcast and sports channels.": "Un forfait t\xE9l\xE9 ordinaire avec les grandes cha\xEEnes g\xE9n\xE9ralistes et de sport.",
  "Most Bundesliga games, free.": "La plupart des matchs de la Bundesliga, gratuits.",
  "MLS NEXT Pro, live and free.": "MLS NEXT Pro, en direct et gratuit.",
  "Selected Ligue 1 games from beIN, free.": "Certains matchs de la Ligue 1 de beIN, gratuits.",
  "A free soccer channel from CBS with selected live games, some Liga MX in English among them.": "Une cha\xEEne de soccer gratuite de CBS avec certains matchs en direct, dont quelques-uns de la Liga MX en anglais.",
  "Broadcast TV. Free with an antenna. Its Premier League games also stream on Peacock.": "T\xE9l\xE9 g\xE9n\xE9raliste, gratuite avec une antenne. Ses matchs de la Premier League passent aussi sur Peacock.",
  "The cable home of the Premier League: around half the games, not on Peacock live.": "La cha\xEEne c\xE2bl\xE9e de la Premier League : environ la moiti\xE9 des matchs, absents de Peacock en direct.",
  "Shows some of the games that are otherwise only on Peacock.": "Montre certains des matchs qui, sinon, ne sont que sur Peacock.",
  "TSN's full streaming plan: every La Liga game, most of them on no TV channel, plus everything on the TSN channels.": "Le forfait complet de TSN en ligne : tous les matchs de La Liga, la plupart sur aucune cha\xEEne de t\xE9l\xE9, plus tout ce qui passe sur les cha\xEEnes TSN.",
  "In Spanish: a free sports channel from Telemundo with a Serie A or Bundesliga game on some weekends.": "En espagnol : une cha\xEEne de sport gratuite de Telemundo, avec un match de la Serie A ou de la Bundesliga certaines fins de semaine.",
  "In Spanish. Broadcast TV, free with an antenna. Premier League, Serie A, Bundesliga and Liga MX games.": "En espagnol. T\xE9l\xE9 g\xE9n\xE9raliste, gratuite avec une antenne. Matchs de la Premier League, de la Serie A, de la Bundesliga et de la Liga MX.",
  "In Spanish. Broadcast TV, free with an antenna.": "En espagnol. T\xE9l\xE9 g\xE9n\xE9raliste, gratuite avec une antenne.",
  "In Spanish. Cable channel from Telemundo.": "En espagnol. Cha\xEEne c\xE2bl\xE9e de Telemundo.",
  "Broadcast TV. Free with an antenna.": "T\xE9l\xE9 g\xE9n\xE9raliste, gratuite avec une antenne.",
  "Cable channel with selected Champions League and Serie A games.": "Cha\xEEne c\xE2bl\xE9e avec certains matchs de la Ligue des champions et de la Serie A.",
  "FOX Sports cable channel.": "Cha\xEEne c\xE2bl\xE9e de FOX Sports.",
  "In Spanish. FOX Sports cable channel.": "En espagnol. Cha\xEEne c\xE2bl\xE9e de FOX Sports.",
  "Cable channel.": "Cha\xEEne c\xE2bl\xE9e.",
  "In Spanish. Cable channel.": "En espagnol. Cha\xEEne c\xE2bl\xE9e.",
  "Cable channel. Its soccer also streams on HBO Max.": "Cha\xEEne c\xE2bl\xE9e. Son soccer passe aussi sur HBO Max.",
  "In Spanish. Cable sports channel from Univision.": "En espagnol. Cha\xEEne c\xE2bl\xE9e de sport d'Univision.",
  /* ---------- Services: Canada ---------- */
  "Champions League, Europa League, Conference League, Bundesliga, the Carabao Cup, England's Championship and the UEFA Nations League.": "Ligue des champions, Ligue Europa, Ligue Conf\xE9rence, Bundesliga, Carabao Cup, Championship d'Angleterre et Ligue des nations de l'UEFA.",
  "Everything on DAZN, plus the Premier League and Serie A through Fubo Sports.": "Tout DAZN, plus la Premier League et la Serie A par Fubo Sports.",
  "Every Premier League game, and Serie A.": "Tous les matchs de la Premier League, et la Serie A.",
  "The five TSN channels, on TV or with TSN Standard: the Northern Super League, a La Liga game most weeks, and selected Champions League, NWSL, MLS and Canada national-team games.": "Les cinq cha\xEEnes TSN, \xE0 la t\xE9l\xE9 ou avec TSN Standard : la Super Ligue du Nord, un match de La Liga presque chaque semaine, et certains matchs de la Ligue des champions, de la NWSL, de la MLS et des \xE9quipes nationales du Canada.",
  "The Canadian Premier League, Canada's national teams, the Concacaf Champions Cup, Nations League and Gold Cup, plus selected Bundesliga and NWSL games.": "La Premi\xE8re Ligue canadienne, les \xE9quipes nationales du Canada, la Coupe des champions, la Ligue des nations et la Gold Cup de la Concacaf, plus certains matchs de la Bundesliga et de la NWSL.",
  "Every MLS game and the Leagues Cup.": "Tous les matchs de la MLS et la Leagues Cup.",
  "England's Women's Super League, plus selected FA Cup and Eredivisie games. On TV or in Sportsnet's own app.": "La Women's Super League d'Angleterre, plus certains matchs de la FA Cup et de l'Eredivisie. \xC0 la t\xE9l\xE9 ou dans l'appli de Sportsnet.",
  "Ligue 1, the Turkish S\xFCper Lig and Liga Portugal.": "Ligue 1, S\xFCper Lig de Turquie et championnat du Portugal.",
  "In French: selected La Liga, MLS, Northern Super League and Canada national-team games.": "En fran\xE7ais : certains matchs de La Liga, de la MLS, de la Super Ligue du Nord et des \xE9quipes nationales du Canada.",
  "A TV package with the TSN, RDS and Sportsnet channels.": "Un forfait t\xE9l\xE9 avec les cha\xEEnes TSN, RDS et Sportsnet.",
  /* ---------- Services: Mexico ---------- */
  "Home games of Am\xE9rica, Cruz Azul, Pumas, Monterrey, Toluca, Atlas and Santos Laguna, also shown on TUDN.": "Les matchs \xE0 domicile d'Am\xE9rica, Cruz Azul, Pumas, Monterrey, Toluca, Atlas et Santos Laguna, aussi diffus\xE9s sur TUDN.",
  "Half of the Champions League and the Premier League, the Bundesliga, Ligue 1, the Concacaf Champions Cup, and Liga MX home games of nine clubs.": "La moiti\xE9 de la Ligue des champions et de la Premier League, la Bundesliga, la Ligue 1, la Coupe des champions de la Concacaf, et les matchs \xE0 domicile de neuf clubs de la Liga MX.",
  "The other half of the Champions League and the Premier League, and the FA Cup. Some games are also on TNT.": "L'autre moiti\xE9 de la Ligue des champions et de la Premier League, et la FA Cup. Certains matchs passent aussi sur TNT.",
  "Serie A, the Eredivisie, the Carabao Cup, Copa Libertadores, half of the Europa League, and home games of Atl\xE9tico San Luis.": "Serie A, Eredivisie, Carabao Cup, Copa Libertadores, la moiti\xE9 de la Ligue Europa et les matchs \xE0 domicile de l'Atl\xE9tico San Luis.",
  "Every home game of Chivas, and selected games of the Mexico national team.": "Tous les matchs \xE0 domicile de Chivas, et certains matchs de l'\xE9quipe nationale du Mexique.",
  "Every MLS game and most of the Leagues Cup.": "Tous les matchs de la MLS et la plus grande partie de la Leagues Cup.",
  "The 2027 Gold Cup and the Concacaf Nations League finals.": "La Gold Cup 2027 et les finales de la Ligue des nations de la Concacaf.",
  "Every La Liga game. It comes with Sky and izzi; no streaming app sells it on its own.": "Tous les matchs de La Liga. Offert avec Sky et izzi; aucune appli ne le vend s\xE9par\xE9ment.",
  "A TV package with the TUDN, ESPN, FOX and TNT channels. Packages differ, so check yours.": "Un forfait t\xE9l\xE9 avec les cha\xEEnes TUDN, ESPN, FOX et TNT. Les forfaits varient : v\xE9rifiez le v\xF4tre.",
  "Mexico national team games, and selected Liga MX and La Liga games. Free on open TV.": "Les matchs de l'\xE9quipe nationale du Mexique, et certains de la Liga MX et de La Liga. Gratuit \xE0 la t\xE9l\xE9.",
  "Home games of Tigres, Puebla, Ju\xE1rez and Atlante, and Mexico national team games. Free on open TV.": "Les matchs \xE0 domicile de Tigres, Puebla, Ju\xE1rez et Atlante, et ceux de l'\xE9quipe nationale du Mexique. Gratuit \xE0 la t\xE9l\xE9.",
  "Half of the Europa League and Conference League, and three games a round of Portugal's league, free on its YouTube channel.": "La moiti\xE9 de la Ligue Europa et de la Ligue Conf\xE9rence, et trois matchs par journ\xE9e du championnat du Portugal, gratuits sur sa cha\xEEne YouTube.",
  "Selected Liga MX Femenil games.": "Certains matchs de la Liga MX Femenil.",
  "Pay-TV channel. Its Liga MX games are also on ViX Premium.": "Cha\xEEne payante. Ses matchs de la Liga MX sont aussi sur ViX Premium.",
  "Pay-TV channel with some of HBO Max's games.": "Cha\xEEne payante avec certains des matchs de HBO Max."
};
var things2 = {
  game: ["match", "matchs"],
  team: ["\xE9quipe", "\xE9quipes"],
  competition: ["comp\xE9tition", "comp\xE9titions"],
  "team or competition": ["\xE9quipe ou comp\xE9tition", "\xE9quipes et comp\xE9titions"],
  player: ["joueur", "joueurs"],
  app: ["appli", "applis"],
  goal: ["but", "buts"],
  assist: ["passe d\xE9cisive", "passes d\xE9cisives"],
  shot: ["tir", "tirs"],
  "key pass": ["passe cl\xE9", "passes cl\xE9s"],
  dribble: ["dribble", "dribbles"],
  "yellow card": ["carton jaune", "cartons jaunes"],
  "red card": ["carton rouge", "cartons rouges"],
  season: ["saison", "saisons"]
};
var FRENCH = { phrases: phrases2, things: things2, names: NAMES2 };

// src/server/calendar.ts
var DAY_MS2 = 24 * 60 * 60 * 1e3;
var LISTED_AHEAD_MS = 14 * DAY_MS2;
var LISTED_BEHIND_MS = 3 * DAY_MS2;
var WORDS = { en: null, es: SPANISH, fr: FRENCH };
function setFan({ country, language: language2 = "en", voice = null }) {
  setCountry(country);
  setVoice(voice);
  speak(language2, WORDS[language2]);
}
function gamesOf(rows, clubs) {
  const mine = new Set(clubs);
  const byId3 = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const game = isWanted(row, mine) ? mapFixture(row) : null;
    if (game) byId3.set(game.id, game);
  }
  return [...byId3.values()].sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || a.id.localeCompare(b.id));
}
function planCalendar(rows, clubs, fan, now = /* @__PURE__ */ new Date()) {
  setFan(fan);
  const games = gamesOf(rows, clubs);
  const near = games.filter((g) => {
    const away = new Date(g.kickoffUtc).getTime() - now.getTime();
    return away < LISTED_AHEAD_MS && away > -LISTED_BEHIND_MS;
  });
  const wanted = listingsNeeded(near);
  return {
    games: games.length,
    listings: wanted.days,
    write: (listings, site, everyHours) => {
      setFan(fan);
      return buildIcs(attachBroadcasts(games, wanted.read(listings)), null, "Pitchside", now, { site, everyHours });
    }
  };
}
var ALERTS_AHEAD_MS = 14 * DAY_MS2;
function planKickoffs(rows, clubs, fan, now = /* @__PURE__ */ new Date()) {
  setFan(fan);
  const games = gamesOf(rows, clubs).filter((g) => {
    const away = new Date(g.kickoffUtc).getTime() - now.getTime();
    return away > 0 && away < ALERTS_AHEAD_MS && (g.status === "scheduled" || g.status === "postponed");
  });
  const wanted = listingsNeeded(games);
  return {
    listings: wanted.days,
    write: (listings) => {
      setFan(fan);
      const alerts = attachBroadcasts(games, wanted.read(listings)).map((g) => ({
        ...widgetGame(g, []),
        note: notificationId(g.id),
        at: alertTime(g).toISOString(),
        ...alertWords(g, []),
        // A day without an hour has nothing to ring for yet.
        off: g.status === "postponed" || g.statusDetail === "Time TBD"
      }));
      return { games: alerts, moved: { title: t("Kickoff moved"), body: t("{matchup} is now {now}. It was {was}."), locale: locale() }, evening: eveningWords() };
    }
  };
}

// src/server/card.ts
init_define_import_meta_env();
var HOME_ZONE = { us: "America/New_York", ca: "America/Toronto", mx: "America/Mexico_City" };
var escape2 = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
var sizeFor = (text, width, most, each = 0.43) => Math.round(Math.min(most, width / Math.max(1, text.length * each)));
function side(team, x) {
  const name = teamName(team);
  const code = (team?.shortName ?? "?").slice(0, 4);
  const color = team?.color ?? "#17643F";
  return `
  <circle cx="${x}" cy="286" r="92" fill="${color}" stroke="#FBF8F0" stroke-width="6"/>
  <text x="${x}" y="308" class="d b" font-size="62" fill="${inkOn(color)}" text-anchor="middle">${escape2(code)}</text>
  <text x="${x}" y="438" class="d s" font-size="${sizeFor(name, 420, 48)}" fill="#FBF8F0" text-anchor="middle">${escape2(name)}</text>`;
}
function draw(game, zone2, where) {
  const kick = formatKickoff(game.kickoffUtc, zone2);
  const noTime = game.statusDetail === "Time TBD";
  const off = game.status === "postponed";
  const middle = off ? said(game.statusDetail ?? "Postponed") : noTime ? t("vs") : kick.clock;
  const under = off || noTime ? "" : zoneName(new Date(game.kickoffUtc), zone2);
  const league = leagueName(game.leagueId).toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <style>.d{font-family:'Barlow Condensed'}.b{font-weight:700}.s{font-weight:600}.m{font-family:'IBM Plex Mono';font-weight:500}</style>
  <rect width="1200" height="630" fill="#0E3C29"/>
  <g fill="none" stroke="#FBF8F0" stroke-opacity="0.12" stroke-width="5"><circle cx="600" cy="300" r="212"/><path d="M600 0V88M600 582V630"/></g>
  <text x="64" y="96" class="d b" font-size="50" fill="#FBF8F0">PITCH<tspan fill="#E5A62E">SIDE</tspan></text>
  <text x="1136" y="76" class="m" font-size="${sizeFor(league, 560, 25, 0.61)}" fill="#FBF8F0" fill-opacity="0.72" text-anchor="end">${escape2(league)}</text>
  <text x="1136" y="112" class="m" font-size="25" fill="#FBF8F0" fill-opacity="0.72" text-anchor="end">${escape2(kick.day.toUpperCase())}</text>
  ${side(getTeam(game.homeTeamId), 236)}
  ${side(getTeam(game.awayTeamId), 964)}
  <text x="600" y="${under ? 318 : 330}" class="d b" font-size="${sizeFor(middle, 330, 104)}" fill="#FBF8F0" text-anchor="middle">${escape2(middle)}</text>
  <text x="600" y="364" class="m" font-size="26" fill="#FBF8F0" fill-opacity="0.72" text-anchor="middle">${escape2(under.toUpperCase())}</text>
  <rect x="64" y="502" width="1072" height="80" rx="12" fill="#FBF8F0" fill-opacity="0.09"/>
  <text x="600" y="556" class="d s" font-size="${sizeFor(where, 1e3, 42)}" fill="#E5A62E" text-anchor="middle">${escape2(where.toUpperCase())}</text>
</svg>`;
}
function planCard(row, fan, asked, now = /* @__PURE__ */ new Date()) {
  setFan(fan);
  const game = mapFixture(row);
  if (!game) return null;
  const zone2 = isZone(asked) ? asked : HOME_ZONE[fan.country];
  const near = Math.abs(new Date(game.kickoffUtc).getTime() - now.getTime()) < 14 * 24 * 60 * 60 * 1e3;
  const wanted = near ? listingsNeeded([game]) : { days: [], read: () => ({}) };
  return {
    listings: wanted.days,
    write: (listings) => {
      setFan(fan);
      const [told] = attachBroadcasts([game], wanted.read(listings));
      const outlets = sureOutlets(told, 3);
      const where = outlets ? t("Watch: {channel}", { channel: outlets }) : t("See where to watch it");
      const kick = formatKickoff(told.kickoffUtc, zone2);
      const when = told.status === "postponed" ? said(told.statusDetail ?? "Postponed") : `${capital(kick.day)}${told.statusDetail === "Time TBD" ? "" : `, ${kick.clock} ${zoneName(new Date(told.kickoffUtc), zone2)}`}`;
      return {
        language: language(),
        title: `${matchupOf(getTeam(told.homeTeamId), getTeam(told.awayTeamId))} \xB7 ${leagueShort(told.leagueId)}`,
        description: `${when}. ${where}. ${t("Open it to see the game in your own time zone.")}`,
        svg: draw(told, zone2, where)
      };
    }
  };
}

// src/server/claims.ts
init_define_import_meta_env();
function claims() {
  const book2 = BOOKS.us;
  const nameOf = (id) => book2.providers.find((p) => p.id === id)?.shortName ?? id;
  return Object.entries(book2.map).flatMap(([id, routes]) => {
    const claimed = (routes ?? []).filter((r) => !r.some).map((r) => r.id);
    const { providerId, name } = getLeague(id);
    const code = feedCodeOf(id);
    if (!claimed.length || !code || !providerId) return [];
    const on = [...new Set(claimed.flatMap((one2) => [one2, ...book2.carriedBy[one2] ?? []]))];
    return [{ number: providerId, code, name, on, said: claimed.map(nameOf).join(" or "), ends: book2.ends[id], vouched: book2.vouched[id]?.on }];
  });
}
function outletsIn(names) {
  return names.flatMap((name) => {
    const found = broadcastFromListing(name);
    return found ? [found.id === "other-tv" ? name : found.id] : [];
  });
}

// src/server/goalNotes.ts
init_define_import_meta_env();
var NOTE_KINDS = ["goals", "cards", "ends", "lineups"];
var SWITCH_OF = { goal: "goals", undone: "goals", red: "cards", break: "ends", over: "ends", lineups: "lineups" };
var gameOf = (row) => mapFixture(row);
var listingsOf = (game) => listingsNeeded([game]).days;
function whereOf(game, listings) {
  const [listed] = attachBroadcasts([game], listingsNeeded([game]).read(listings));
  return alertWords(listed ?? game, []).where;
}
var namesOf = (game) => ({ home: teamName(getTeam(game.homeTeamId)) || t("Home"), away: teamName(getTeam(game.awayTeamId)) || t("Away") });
var scoreOf = (row, names) => `${names.home} ${row.goals.home ?? 0}\u2013${row.goals.away ?? 0} ${names.away}`;
var MINUTE = 60;
function goalNote({ kind, row, side: side2 = "home", player, minute, how }, game, fan, listings) {
  setFan(fan);
  const names = namesOf(game);
  const team = names[side2];
  const score = scoreOf(row, names);
  const clock = minute ? `${minute}'` : "";
  const total = (row.goals.home ?? 0) + (row.goals.away ?? 0);
  switch (kind) {
    case "goal": {
      const who = player ? how === "own" ? t("Own goal by {player}, {minute}", { player, minute: clock }) : how === "penalty" ? t("{player}, {minute}, from the penalty spot", { player, minute: clock }) : `${player}, ${clock}` : clock;
      return { title: t("Goal for {team}", { team }), body: `${score}. ${who ? `${who.replace(/, $/, "")}. ` : ""}${whereOf(game, listings)}.`, name: `goal-${game.id}-${side2}-${total}`, lasts: 20 * MINUTE };
    }
    case "undone":
      return { title: t("No goal"), body: t("The goal for {team} does not count. {score}.", { team, score }), name: `goal-${game.id}-${side2}-${total + 1}`, lasts: 20 * MINUTE };
    case "red":
      return { title: t("Red card for {team}", { team }), body: `${player ? `${player}, ${clock}. ` : ""}${score}.`, name: `red-${game.id}-${side2}-${minute ?? ""}`, lasts: 30 * MINUTE };
    case "break":
      return { title: t("Half-time"), body: `${score}.`, name: `break-${game.id}`, lasts: 15 * MINUTE };
    case "over": {
      const kicks = row.score?.penalty;
      const shootout = row.fixture.status.short === "PEN" && kicks?.home != null && kicks.away != null;
      const winner = shootout && kicks.home > kicks.away ? names.home : names.away;
      const more = shootout ? ` ${t("Penalties: {n}\u2013{m} to {team}.", { n: Math.max(kicks.home, kicks.away), m: Math.min(kicks.home, kicks.away), team: winner })}` : row.fixture.status.short === "AET" ? ` ${t("After extra time.")}` : "";
      return { title: t("Full time"), body: `${score}.${more}`, name: `over-${game.id}`, lasts: 6 * 60 * MINUTE };
    }
  }
}
function lineupsNote(game, fan, listings, now = Date.now()) {
  setFan(fan);
  const minutes = Math.max(1, Math.round((Date.parse(game.kickoffUtc) - now) / 6e4));
  const matchup = matchupOf(getTeam(game.homeTeamId), getTeam(game.awayTeamId));
  return {
    title: t("Lineups are out"),
    body: `${matchup}. ${tn(minutes, "Kickoff in {n} minute.", "Kickoff in {n} minutes.")} ${whereOf(game, listings)}.`,
    name: `lineups-${game.id}`,
    lasts: minutes * MINUTE
  };
}
var CLOCK_RUNS = /* @__PURE__ */ new Set(["1H", "2H", "ET", "LIVE"]);
function liveState(row, fan, hide, now = Date.now()) {
  setFan(fan);
  const { short, elapsed, extra } = row.fixture.status;
  const over = ["FT", "AET", "PEN", "ABD", "AWD", "WO", "CANC", "PST"].includes(short);
  const state = { over };
  if (!hide) {
    state.h = row.goals.home ?? 0;
    state.a = row.goals.away ?? 0;
    const goals = (row.events ?? []).filter((e) => e.type === "Goal" && !/missed/i.test(e.detail ?? "") && !/shoot/i.test(e.comments ?? ""));
    const last = goals[goals.length - 1];
    if (last?.player?.name && last.time.elapsed != null) state.last = `${last.player.name} ${last.time.elapsed}${last.time.extra ? `+${last.time.extra}` : ""}'`;
  }
  if (CLOCK_RUNS.has(short) && elapsed != null) {
    const { first, second } = row.fixture.periods ?? { first: null, second: null };
    const began = short === "1H" && first ? first : short === "2H" && second ? second - 45 * 60 : null;
    const heard = Math.floor(now / 1e3) - (elapsed + (extra ?? 0)) * 60;
    state.from = began && Math.abs(began - heard) < 4 * 60 ? began : heard;
  } else {
    state.label = short === "HT" || short === "BT" ? t(short === "HT" ? "Half-time" : "Break") : short === "P" ? t("Penalties") : over ? t(["FT", "AET", "PEN"].includes(short) ? "Full time" : "Stopped") : t("Stopped");
  }
  return state;
}

// src/server/goalWatch.ts
init_define_import_meta_env();
var NAME_WAIT_MS = 25e3;
var ASLEEP_MS = 5 * 6e4;
var REMEMBER_MS = 6 * 36e5;
var NEW_UNTIL_MINUTE = 10;
var PLAYING = /* @__PURE__ */ new Set(["1H", "HT", "2H", "ET", "BT", "P", "INT", "SUSP", "LIVE"]);
var FINISHED = /* @__PURE__ */ new Set(["FT", "AET", "PEN"]);
var SIDES2 = ["home", "away"];
var isGoal = (e) => e.type === "Goal" && !/missed/i.test(e.detail ?? "") && !/shoot/i.test(e.comments ?? "");
var isRed = (e) => e.type === "Card" && /red card|second yellow/i.test(e.detail ?? "");
var of = (row, side2, what) => (row.events ?? []).filter((e) => e.team?.id === row.teams[side2].id && what(e));
var minuteOf = (e) => e?.time?.elapsed == null ? void 0 : `${e.time.elapsed}${e.time.extra ? `+${e.time.extra}` : ""}`;
var howOf = (e) => /own/i.test(e?.detail ?? "") ? "own" : /penalty/i.test(e?.detail ?? "") ? "penalty" : void 0;
var fresh = (on) => ({ s: "NS", g: [0, 0], r: [0, 0], on });
var asItIs = (row, on) => ({
  s: row.fixture.status.short,
  g: [row.goals.home ?? 0, row.goals.away ?? 0],
  r: [of(row, "home", isRed).length, of(row, "away", isRed).length],
  on
});
function look(before, rows, now, lastLook) {
  const awake = lastLook !== null && now - lastLook < ASLEEP_MS;
  const seen = {};
  for (const [id, was] of Object.entries(before)) if (now - was.on < REMEMBER_MS) seen[id] = was;
  const news = [];
  for (const row of rows) {
    const id = String(row.fixture.id);
    const status = row.fixture.status.short;
    const playing = PLAYING.has(status);
    const finished = FINISHED.has(status);
    const known = seen[id];
    if (!playing && !finished) {
      if (known) seen[id] = { ...known, s: status, on: now };
      continue;
    }
    if (!awake || !known && (!playing || (row.fixture.status.elapsed ?? 0) > NEW_UNTIL_MINUTE)) {
      seen[id] = asItIs(row, now);
      continue;
    }
    const was = known ?? fresh(now);
    if (FINISHED.has(was.s)) continue;
    const is = { s: status, g: [...was.g], r: [...was.r], on: now, ...was.b ? { b: true } : {} };
    SIDES2.forEach((side2, i) => {
      const goals = row.goals[side2] ?? was.g[i];
      if (goals < was.g[i]) {
        news.push({ kind: "undone", row, side: side2, minute: row.fixture.status.elapsed ? String(row.fixture.status.elapsed) : void 0 });
        is.g[i] = goals;
        return;
      }
      if (goals > was.g[i]) {
        const named = of(row, side2, isGoal);
        const waited = was.w ? now - was.w : 0;
        if (named.length < goals && waited < NAME_WAIT_MS && playing) {
          is.w = was.w ?? now;
          return;
        }
        const last = named.length >= goals ? named[named.length - 1] : void 0;
        news.push({ kind: "goal", row, side: side2, player: last?.player?.name ?? void 0, minute: minuteOf(last) ?? (row.fixture.status.elapsed ? String(row.fixture.status.elapsed) : void 0), how: howOf(last) });
        is.g[i] = goals;
      }
      const reds = of(row, side2, isRed);
      if (reds.length > was.r[i]) {
        const last = reds[reds.length - 1];
        news.push({ kind: "red", row, side: side2, player: last.player?.name ?? void 0, minute: minuteOf(last) });
      }
      is.r[i] = Math.max(was.r[i], reds.length);
    });
    if (status === "HT" && !was.b) {
      news.push({ kind: "break", row });
      is.b = true;
    }
    if (finished) news.push({ kind: "over", row });
    seen[id] = is;
  }
  return { seen, news };
}
function gone(before, rows) {
  const listed = new Set(rows.map((r) => String(r.fixture.id)));
  return Object.entries(before).filter(([id, was]) => PLAYING.has(was.s) && !listed.has(id)).map(([id]) => id);
}

// src/server/guide.ts
init_define_import_meta_env();

// src/data/prices.ts
init_define_import_meta_env();
var PRICES = {
  us: {
    currency: "USD",
    reviewedOn: "2026-12-22",
    of: {
      peacock: { monthly: 12.99, plan: "Premium" },
      "paramount-plus": { monthly: 8.99, plan: "Essential" },
      "espn-plus": { monthly: 13.99, plan: "ESPN Select" },
      "espn-unlimited": { monthly: 31.99 },
      "apple-tv-mls": { monthly: 14.99 },
      fox: { monthly: 19.99 },
      "hbo-max": { monthly: 18.49, plan: "Standard" },
      univision: { monthly: 6.99, plan: "ViX Premium" },
      dazn: { monthly: 34.99 },
      "bein-connect": { monthly: 5.99 },
      fanatiz: { monthly: 9.99 },
      "prime-video": { monthly: 8.99 },
      netflix: { monthly: 8.99 },
      "youtube-tv": { monthly: 89.99 },
      "hulu-live": { monthly: 99.99 },
      fubo: { monthly: 88.99, plan: "Pro" },
      "sling-orange": { monthly: 45.99 },
      "sling-blue": { monthly: 45.99 },
      directv: { monthly: 94.99 }
    }
  },
  ca: {
    currency: "CAD",
    reviewedOn: "2026-12-22",
    of: {
      dazn: { monthly: 34.99 },
      "dazn-plus": { monthly: 54.99 },
      fubo: { monthly: 31.49, plan: "Fubo Sports" },
      tsn: { monthly: 24.99, plan: "TSN Standard" },
      "tsn-plus": { monthly: 29.99 },
      sportsnet: { monthly: 34.99 },
      "apple-tv-mls": { monthly: 14.99 }
    }
  },
  mx: {
    currency: "MXN",
    reviewedOn: "2026-12-22",
    of: {
      univision: { monthly: 149 },
      fox: { monthly: 225 },
      "hbo-max": { monthly: 179 },
      "disney-plus": { monthly: 339 },
      "prime-video": { monthly: 129 },
      "apple-tv-mls": { monthly: 199 },
      netflix: { monthly: 139 }
    }
  }
};

// src/lib/money.ts
init_define_import_meta_env();
function money(amount, several = false) {
  const { currency } = PRICES[currentBook().country];
  const text = new Intl.NumberFormat(locale(), { style: "currency", currency, currencyDisplay: several ? "symbol" : "narrowSymbol", minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount);
  return text.replace(/\u00a0/g, " ");
}
function priceLine(price, several = false) {
  if (!price) return t("Price varies");
  const blanks = { price: money(price.monthly, several), plan: price.plan ?? "" };
  return price.plan ? t("{plan}: {price} a month", blanks) : t("{price} a month", blanks);
}

// src/lib/stakes.ts
init_define_import_meta_env();

// src/services/matchExtras.ts
init_define_import_meta_env();
var LINEUP_TTL_MS = 10 * 60 * 1e3;
var LINEUP_PREMATCH_TTL_MS = 3 * 60 * 1e3;
var TABLE_TTL_MS = 60 * 60 * 1e3;
var LIVE_REPORT_TTL_MS = 30 * 1e3;
var FINAL_REPORT_TTL_MS = 24 * 60 * 60 * 1e3;
var STATS = [
  ["Ball Possession", "Possession"],
  ["expected_goals", "Expected goals (xG)"],
  ["Total Shots", "Shots"],
  ["Shots on Goal", "Shots on target"],
  ["Shots off Goal", "Shots off target"],
  ["Blocked Shots", "Blocked shots"],
  ["Shots insidebox", "Shots from inside the box"],
  ["Shots outsidebox", "Shots from outside the box"],
  ["Corner Kicks", "Corners"],
  ["Fouls", "Fouls"],
  ["Offsides", "Offsides"],
  ["Yellow Cards", "Yellow cards"],
  ["Red Cards", "Red cards"],
  ["Goalkeeper Saves", "Saves"],
  ["goals_prevented", "Goals prevented"],
  ["Total passes", "Passes"],
  ["Passes accurate", "Passes completed"],
  ["Passes %", "Pass accuracy"],
  ["Free Kicks", "Free kicks"]
];
var STAT_LABEL = new Map(STATS);

// src/lib/stakes.ts
var DERBIES = [
  // England
  [42, 47, "The North London derby"],
  [40, 45, "The Merseyside derby"],
  [33, 50, "The Manchester derby"],
  [33, 40, "The North West derby"],
  [34, 746, "The Tyne-Wear derby"],
  [51, 52, "The M23 derby"],
  [49, 36, "The West London derby"],
  // Spain
  [529, 541, "El Cl\xE1sico"],
  [541, 530, "The Madrid derby"],
  [536, 543, "The Seville derby"],
  [531, 548, "The Basque derby"],
  [529, 540, "The Barcelona derby"],
  [532, 539, "The Valencia derby"],
  [538, 544, "The Galician derby"],
  // Italy
  [489, 505, "The Milan derby"],
  [497, 487, "The Rome derby"],
  [496, 503, "The Turin derby"],
  [496, 505, "The Derby d'Italia"],
  // Germany
  [157, 165, "Der Klassiker"],
  [165, 174, "The Ruhr derby"],
  [163, 192, "The Rhine derby"],
  [175, 162, "The northern derby"],
  // France, Portugal, the Netherlands, Scotland, Turkey
  [85, 81, "Le Classique"],
  [85, 114, "The Paris derby"],
  [80, 1063, "The Rh\xF4ne derby"],
  [84, 91, "The C\xF4te d\u2019Azur derby"],
  [211, 212, "O Cl\xE1ssico"],
  [211, 228, "The Lisbon derby"],
  [194, 209, "De Klassieker"],
  [247, 257, "The Old Firm derby"],
  [249, 254, "The Edinburgh derby"],
  [645, 611, "The Intercontinental derby"],
  [645, 549, "An Istanbul derby"],
  [611, 549, "An Istanbul derby"],
  // Mexico
  [2287, 2278, "The Cl\xE1sico Nacional"],
  [2279, 2282, "The Cl\xE1sico Regio"],
  [2287, 2295, "The Cl\xE1sico Joven"],
  [2287, 2286, "The Cl\xE1sico Capitalino"],
  [2278, 2283, "The Cl\xE1sico Tapat\xEDo"],
  // The U.S. and Canada
  [1605, 1616, "El Tr\xE1fico"],
  [1604, 1602, "The Hudson River derby"],
  [9568, 1598, "The Florida derby"],
  [1597, 1600, "The Texas derby"],
  [1596, 1605, "The California Cl\xE1sico"],
  [2242, 1613, "The Hell Is Real derby"],
  [1601, 1614, "The Canadian Classique"],
  [1595, 1617, "A Cascadia derby"],
  [1595, 1603, "A Cascadia derby"],
  [1617, 1603, "A Cascadia derby"],
  // Argentina and Brazil
  [451, 435, "The Supercl\xE1sico"],
  [436, 453, "The Avellaneda derby"],
  [127, 124, "The Fla-Flu"],
  [131, 121, "The Derby Paulista"],
  [130, 119, "The Grenal"]
];
var LONDON = /* @__PURE__ */ new Set([42, 47, 49, 36, 55, 52, 48]);
function derbyOf(fixture) {
  const [a, b] = [fixture.homeTeamId, fixture.awayTeamId].map((id) => Number(getTeam(id)?.providerId ?? 0));
  const known = DERBIES.find(([x, y]) => x === a && y === b || x === b && y === a);
  if (known) return said(known[2]);
  return LONDON.has(a) && LONDON.has(b) ? t("A London derby") : null;
}
function roundLine(round) {
  const r = (round ?? "").trim().toLowerCase();
  if (/^(?:cup )?final$/.test(r)) return t("The final. The winner takes the trophy.");
  if (/3rd place|third place/.test(r)) return t("The game for third place.");
  if (/semi-?finals?/.test(r)) return t("A place in the final is at stake.");
  if (/quarter-?finals?/.test(r)) return t("A place in the semifinals is at stake.");
  if (/round of 16|8th finals|1\/8/.test(r)) return t("A place in the quarterfinals is at stake.");
  if (/round of 32|16th finals|1\/16|knockout (?:round )?play-?offs/.test(r)) return t("A place in the round of 16 is at stake.");
  if (/round of (?:64|128)|32nd finals|\d(?:st|nd|rd|th) round|play-?offs?/.test(r)) return t("A place in the next round is at stake.");
  return null;
}

// src/server/guide.ts
var DAY_MS3 = 24 * 60 * 60 * 1e3;
var EASTERN = "America/New_York";
var ROOT = { en: "/soccer", es: "/futbol", fr: "/fr/soccer" };
var guideRoot = (tongue2) => ROOT[tongue2];
var TONGUES = { en: "English", es: "Espa\xF1ol", fr: "Fran\xE7ais" };
var LANGUAGES = Object.keys(ROOT);
var inEach = (path) => Object.fromEntries(LANGUAGES.map((l) => [l, path(l)]));
var ORDER = { en: ["us", "ca", "mx"], es: ["mx", "us", "ca"], fr: ["ca", "us", "mx"] };
var CLOCKS = {
  en: [
    [EASTERN, "Eastern: New York, Toronto"],
    ["America/Los_Angeles", "Pacific: Los Angeles, Vancouver"],
    ["America/Chicago", "Central: Chicago, Winnipeg"],
    ["America/Denver", "Mountain: Denver, Calgary"],
    ["America/Mexico_City", "Mexico City"]
  ],
  es: [
    ["America/Mexico_City", "Mexico City"],
    [EASTERN, "Eastern: New York, Toronto"],
    ["America/Chicago", "Central: Chicago, Winnipeg"],
    ["America/Denver", "Mountain: Denver, Calgary"],
    ["America/Los_Angeles", "Pacific: Los Angeles, Vancouver"]
  ],
  fr: [
    [EASTERN, "Eastern: New York, Toronto"],
    ["America/Halifax", "Atlantic: Halifax, Moncton"],
    ["America/Chicago", "Central: Chicago, Winnipeg"],
    ["America/Denver", "Mountain: Denver, Calgary"],
    ["America/Los_Angeles", "Pacific: Los Angeles, Vancouver"]
  ]
};
var speakFor = (country, tongue2) => setFan({ country, language: tongue2 });
function inLanguage(tongue2, job) {
  const [was, where] = [language(), currentBook().country];
  speakFor(where, tongue2);
  try {
    return job();
  } finally {
    speakFor(where, was);
  }
}
var guideDay = (at) => formatKickoff(new Date(at).toISOString(), EASTERN).dateKey;
var later = (day, days) => new Date(Date.parse(`${day}T12:00:00Z`) + days * DAY_MS3).toISOString().slice(0, 10);
var NOBODY = /* @__PURE__ */ new Set();
var importance = new Map(Object.keys(LEAGUES).map((id, i) => [id, i]));
function gamesOf2(rows, day) {
  const games = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const game = isMappedProviderId(String(row.league.id)) && isWanted(row, NOBODY) ? mapFixture(row) : null;
    if (game && (!day || guideDay(game.kickoffUtc) === day)) games.set(game.id, game);
  }
  const rank = (g) => importance.get(g.leagueId) ?? 999;
  return [...games.values()].sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || rank(a) - rank(b) || a.id.localeCompare(b.id));
}
var titleOf = (game) => matchupOf(getTeam(game.homeTeamId), getTeam(game.awayTeamId));
var slugOf = (text) => text.normalize("NFD").replace(new RegExp("\\p{Mn}", "gu"), "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
var pathOf = (game, tongue2) => inLanguage(tongue2, () => `${ROOT[tongue2]}/${guideDay(game.kickoffUtc)}/${slugOf(titleOf(game))}-${game.id}`);
var dayPath = (day, today, tongue2) => day === today ? ROOT[tongue2] : `${ROOT[tongue2]}/${day}`;
var gameIdIn = (slug) => /-(\d{1,9})$/.exec(slug)?.[1] ?? "";
var escape3 = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
var STYLE = `
@font-face{font-family:'Barlow Condensed';font-weight:700;font-display:swap;src:url(/fonts/barlow-condensed-700.woff2) format('woff2')}
@font-face{font-family:'IBM Plex Sans';font-weight:400;font-display:swap;src:url(/fonts/ibm-plex-sans-400.woff2) format('woff2')}
@font-face{font-family:'IBM Plex Sans';font-weight:600;font-display:swap;src:url(/fonts/ibm-plex-sans-600.woff2) format('woff2')}
:root{color-scheme:light dark;--paper:#f3efe4;--hi:#fbf8f0;--ink:#121813;--muted:#565e57;--line:#d3cec0;--green:#0e3c29;--button:#0e3c29;--mark:#b07a10}
@media(prefers-color-scheme:dark){:root{--paper:#0e1411;--hi:#171f1a;--ink:#eceee8;--muted:#9ba59d;--line:#2c3630;--green:#a3dfbd;--button:#134a33;--mark:#e5a62e}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.5 'IBM Plex Sans',-apple-system,'Segoe UI',sans-serif}
.page{max-width:720px;margin:0 auto;padding:16px 16px 48px}
a{color:var(--green)}
h1,h2,h3,.brand,.cta{font-family:'Barlow Condensed','Arial Narrow',sans-serif;font-weight:700;line-height:1.1}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:2px solid var(--ink);padding-bottom:4px}
.brand{display:flex;align-items:center;gap:8px;min-height:44px;font-size:28px;letter-spacing:.01em;text-transform:uppercase;text-decoration:none;color:var(--green)}
.brand b{color:var(--mark)}
.tongues{display:flex;gap:16px}
.tongues a{display:inline-flex;align-items:center;min-height:44px}
.trail{margin:8px 0 0;font-size:15px}
.trail a{display:inline-flex;align-items:center;min-height:44px}
h1{margin:6px 0 0;font-size:clamp(34px,9vw,48px);text-transform:uppercase;overflow-wrap:anywhere}
h2{margin:32px 0 12px;font-size:26px;text-transform:uppercase;color:var(--green)}
h3{margin:0;font-size:22px}
p{margin:8px 0 0}
.kind,.small{color:var(--muted);font-size:15px}
.lead{font-size:19px}
.card,.games>li{background:var(--hi);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-top:10px}
.outlets,.games,.days,.more{list-style:none;margin:0;padding:0}
.outlets li{padding:10px 0 0}
.outlets strong{display:block}
table{width:100%;border-collapse:collapse}
th,td{text-align:left;padding:9px 0;border-top:1px solid var(--line);font-weight:400;vertical-align:top}
tr:first-child th,tr:first-child td{border-top:0}
td{text-align:right;font-weight:600;padding-left:12px}
.cta{display:flex;align-items:center;justify-content:center;min-height:52px;margin-top:24px;padding:12px 18px;border-radius:8px;background:var(--button);color:#fbf8f0;font-size:21px;text-decoration:none;text-align:center}
.days{display:flex;gap:8px;margin:16px -16px 0;padding:0 16px 6px;overflow-x:auto}
.days a,.days span{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:8px;background:var(--hi);text-decoration:none;font-weight:600;white-space:nowrap}
.days [aria-current]{background:var(--button);border-color:var(--button);color:#fbf8f0}
.more li{border-top:1px solid var(--line)}
.more a{display:block;padding:11px 0;font-weight:600;text-decoration:none}
.more span{text-decoration:underline}
.more small{display:block;color:var(--muted);font-size:15px;font-weight:400}
.games h2{margin:0;font-size:22px;text-transform:none}
.games h2 a{display:inline-flex;align-items:center;min-height:44px}
.games time{font-size:15px;font-weight:600}
.games .kind{margin:0}
dl{margin:8px 0 0}
dl div{display:flex;gap:10px;padding:3px 0}
dt{flex:0 0 112px;color:var(--muted)}
dd{margin:0}
footer{margin-top:36px;padding-top:12px;border-top:1px solid var(--line);color:var(--muted);font-size:15px}
footer a{display:inline-flex;align-items:center;min-height:44px;margin-right:16px}
@media(min-width:600px){.days{flex-wrap:wrap;margin-inline:0;padding-inline:0}}
@media(max-width:380px){td{padding-left:8px}}
`.replace(/\n/g, "");
var OWN_CLOCK = `(function(){try{var r=document.getElementById('own'),t=r.querySelector('time'),l=document.documentElement.lang,f=l==='fr',p=function(s){return s.toLowerCase().replace(/[\\s.,]/g,'')},m=new Date(t.dateTime).toLocaleString({es:'es-MX',fr:'fr-CA'}[l]||'en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',hour12:!f}).replace(/ de /g,' ');if(f)m=m.replace(/(\\s)1(?=\\s[a-z\xE9\xFB])/,'$11er').replace(/(\\sh)\\s00$/,'$1');if([].some.call(r.parentNode.querySelectorAll('td'),function(d){return p(d.textContent)===p(m)}))return;t.textContent=m.charAt(0).toUpperCase()+m.slice(1);r.hidden=false}catch(e){}})()`;
var DAY_IN_SIGHT = `(function(){var d=document.querySelector('.days [aria-current]'),l=d&&d.closest('ul');if(l)l.scrollLeft=d.offsetLeft-(l.clientWidth-d.offsetWidth)/2})()`;
function sheet({ title, description, paths, useful, body, data = [], picture, script }, site) {
  const tongue2 = language();
  const [name, line, link] = [escape3(title), escape3(description), escape3(site.address + paths[tongue2])];
  const others = LANGUAGES.filter((l) => l !== tongue2);
  return `<!doctype html>
<html lang="${tongue2}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name} \xB7 Pitchside</title>
<meta name="description" content="${line}">
${site.open && useful ? "" : '<meta name="robots" content="noindex">\n'}<link rel="canonical" href="${link}">
${LANGUAGES.map((l) => `<link rel="alternate" hreflang="${l}" href="${escape3(site.address + paths[l])}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${escape3(site.address + paths.en)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="preload" href="/fonts/barlow-condensed-700.woff2" as="font" type="font/woff2" crossorigin>
<meta name="theme-color" content="#f3efe4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0e1411" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Pitchside">
<meta property="og:url" content="${link}">
<meta property="og:title" content="${name}">
<meta property="og:description" content="${line}">
<meta property="og:image" content="${escape3(site.address + (picture ?? "/og.png"))}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<style>${STYLE}</style>
${data.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": data }).replace(/</g, "\\u003c")}</script>
` : ""}</head>
<body>
<div class="page">
<header class="top"><a class="brand" href="/"><img src="/favicon.svg" width="30" height="30" alt=""><span>Pitch<b>side</b></span></a><nav class="tongues" aria-label="${escape3(t("Language"))}">${others.map((l) => `<a href="${escape3(paths[l])}" hreflang="${l}" lang="${l}">${TONGUES[l]}</a>`).join("")}</nav></header>
<main>
${body}
</main>
<footer><p>${escape3(t("Channels can change, so check before kickoff."))} ${escape3(t("Pitchside never shows the games itself and is not connected with any league, club or broadcaster."))}</p><p><a href="${ROOT[tongue2]}">${escape3(t("Soccer on TV today"))}</a><a href="/sources">${escape3(t("Where our data comes from"))}</a></p></footer>
</div>
${script ? `<script>${script}</script>
` : ""}</body>
</html>
`;
}
var wholeDay = (day) => {
  const text = new Intl.DateTimeFormat(locale(), { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(/* @__PURE__ */ new Date(`${day}T12:00:00Z`));
  if (language() === "en") return text;
  const plain = text.replace(",", "");
  return language() === "fr" ? plain.replace(" 1 ", " 1er ") : plain;
};
var shortDay = (day) => formatKickoff(`${day}T12:00:00Z`, "UTC").day;
var onClock = (game, clock) => formatKickoff(game.kickoffUtc, CLOCKS[language()][clock][0]);
var hourUnknown = (game) => game.statusDetail === "Time TBD";
var isOver = (game, now) => game.status === "final" || game.status !== "postponed" && new Date(game.kickoffUtc).getTime() < now.getTime() - 4 * 60 * 60 * 1e3;
function clockLine(game) {
  if (game.status === "postponed") return said(game.statusDetail ?? "Postponed");
  if (hourUnknown(game)) return said("Time TBD");
  return t("{time} Eastern \xB7 {other} Pacific", { time: onClock(game, 0).clock, other: onClock(game, 1).clock });
}
function plan2(games, tongue2) {
  const wanted = Object.fromEntries(
    COUNTRIES.map((country) => {
      speakFor(country, tongue2);
      return [country, listingsNeeded(games)];
    })
  );
  return {
    listings: Object.fromEntries(COUNTRIES.map((c) => [c, wanted[c].days])),
    /** The games as one country sees them. What is read about them has to be read before the next country is asked. */
    seenFrom: (country, found, read) => {
      speakFor(country, tongue2);
      return read(attachBroadcasts(games, wanted[country].read(found[country] ?? {})));
    }
  };
}
function planDay(rows, day, tongue2, today) {
  const games = gamesOf2(rows, day);
  const { listings, seenFrom } = plan2(games, tongue2);
  return {
    listings,
    write: (found, site) => {
      const where = Object.fromEntries(COUNTRIES.map((c) => [c, seenFrom(c, found, (seen) => seen.map((g) => sureOutlets(g, 4) || said(currentBook().noListing)))]));
      speakFor(ORDER[tongue2][0], tongue2);
      const isToday = day === today;
      const heading = isToday ? t("Soccer on TV today") : t("Soccer on TV, {day}", { day: shortDay(day) });
      const biggest = [...games].sort((a, b) => (importance.get(a.leagueId) ?? 999) - (importance.get(b.leagueId) ?? 999)).slice(0, 3);
      const description = games.length ? t("{games} on {day}, each with its kickoff and its channel in the U.S., Canada and Mexico: {some}.", { games: count(games.length, "game"), day: wholeDay(day), some: biggest.map(titleOf).join(", ") }) : t("No games on {day} in the competitions Pitchside follows.", { day: wholeDay(day) });
      const names = { us: t("United States|button"), ca: t("Canada"), mx: t("Mexico") };
      const days = Array.from({ length: 8 }, (_, i) => later(today, i));
      const body = `<h1>${escape3(heading)}</h1>
<p class="lead">${escape3(games.length ? t("{games} on {day}, each with its channel in the U.S., Canada and Mexico.", { games: count(games.length, "game"), day: wholeDay(day) }) : description)}</p>
<nav aria-label="${escape3(t("Days"))}"><ul class="days">${days.map((d) => {
        const label = escape3(d === today ? t("Today") : capital(shortDay(d)));
        return `<li>${d === day ? `<span aria-current="page">${label}</span>` : `<a href="${dayPath(d, today, tongue2)}">${label}</a>`}</li>`;
      }).join("")}</ul></nav>
<ul class="games">
${games.map(
        (g, i) => `<li><time datetime="${g.kickoffUtc}">${escape3(clockLine(g))}</time>
<h2><a href="${pathOf(g, tongue2)}">${escape3(titleOf(g))}</a></h2>
<p class="kind">${escape3(leagueName(g.leagueId))}</p>
<dl>${ORDER[tongue2].map((c) => `<div><dt>${escape3(names[c])}</dt><dd>${escape3(where[c][i])}</dd></div>`).join("")}</dl></li>`
      ).join("\n")}
</ul>
<a class="cta" href="/">${escape3(t("See only your teams, on your clock"))}</a>`;
      return sheet(
        {
          title: isToday ? t("Soccer on TV today, {day}", { day: shortDay(day) }) : heading,
          description,
          paths: inEach((l) => dayPath(day, today, l)),
          useful: games.length > 0,
          body,
          script: DAY_IN_SIGHT
        },
        site
      );
    }
  };
}
function outletNote(d, country) {
  if (d.id === "other-tv") return t("Named in the listing for this game. We don't know this outlet well enough to say what it costs.");
  if (d.kind === "free") return t("No subscription needed.");
  const list = andList(d.carriers ?? []);
  if (d.kind === "linear" && !d.antenna) return list ? t("A TV channel. Carried by {list}.", { list }) : t("A TV channel. Needs an antenna or a TV package.");
  const price = PRICES[country].of[d.id];
  return [d.kind === "linear" ? t("Broadcast TV. Free with an antenna.") : price ? `${priceLine(price, true)}.` : t("A subscription service."), list ? t("Also inside {list}.", { list }) : ""].filter(Boolean).join(" ");
}
function readPlace(game, country) {
  const access2 = accessFor(game, []);
  const known = access2.state !== "unknown";
  const outlets = !known ? [] : access2.state === "pending" ? destinationsForFixture(game, []).filter((d) => !d.some) : sureDestinations(game);
  const rows = outlets.map((d) => `<li><strong>${escape3(d.name + tongueOf(d))}</strong>${escape3(outletNote(d, country))}</li>`).join("");
  const intro = !known ? said(currentBook().noListing) : access2.usual ? t("Usually here. Not confirmed for this game.") : access2.state === "pending" ? t("One of these. The broadcaster has not said which yet.") : "";
  const note = listingNote(game);
  return {
    known,
    sure: known && access2.state !== "pending" ? outlets.map((d) => d.name) : [],
    line: known ? t("In {place} it is on {channels}.", { place: said(currentBook().place), channels: access2.state === "pending" ? sureOutlets(game) : andList(outlets.slice(0, 4).map((d) => d.shortName + tongueOf(d))) }) : t("No channel has been named in {place} yet.", { place: said(currentBook().place) }),
    brief: known ? sureOutlets(game, 3) : "",
    card: `<section class="card"><h3>${escape3(said(currentBook().name))}</h3>${intro ? `<p>${escape3(intro)}</p>` : ""}${rows ? `<ul class="outlets">${rows}</ul>` : ""}${note ? `<p class="small">${escape3(note)}</p>` : ""}</section>`
  };
}
function kindOf(game) {
  const round = /^(?:regular season|apertura|clausura|league stage|group stage) - (\d+)$/i.exec(game.round ?? "")?.[1];
  return [leagueName(game.leagueId), derbyOf(game) ?? "", round ? t("Round {n}", { n: round }) : "", game.venue].filter(Boolean).join(" \xB7 ");
}
function opening(game, now) {
  const matchup = titleOf(game);
  const [first, second] = [onClock(game, 0), onClock(game, 1)];
  const day = wholeDay(first.dateKey);
  if (game.status === "postponed") return t("{matchup} was due on {day}: {status}.", { matchup, day, status: said(game.statusDetail ?? "Postponed").toLowerCase() });
  if (isOver(game, now)) return t("{matchup} was played on {day}. Pitchside has the lineups, the goals and the table.", { matchup, day });
  if (hourUnknown(game)) return t("{matchup} is planned for {day}. The time is not set yet.", { matchup, day });
  return t("{matchup} kicks off on {day} at {time} Eastern ({other} Pacific).", { matchup, day, time: first.clock, other: second.clock });
}
function gameData(game, site, link, picture, sure, now) {
  const team = (id) => ({ "@type": "SportsTeam", name: getTeam(id)?.name ?? "" });
  const status = game.status !== "postponed" ? "EventScheduled" : game.statusDetail === "Cancelled" ? "EventCancelled" : "EventPostponed";
  const event = {
    "@type": "SportsEvent",
    "@id": `${link}#game`,
    name: titleOf(game),
    sport: "Soccer",
    // The day alone while the hour is not set.
    startDate: hourUnknown(game) ? guideDay(game.kickoffUtc) : game.kickoffUtc,
    eventStatus: `https://schema.org/${status}`,
    ...game.venue ? { location: { "@type": "Place", name: game.venue } } : {},
    homeTeam: team(game.homeTeamId),
    awayTeam: team(game.awayTeamId),
    superEvent: { "@type": "SportsEvent", name: `${leagueName(game.leagueId)} ${seasonLabel(getLeague(game.leagueId), game.season ?? "")}`.trim() },
    image: site.address + picture,
    url: link
  };
  const services = COUNTRIES.flatMap((country) => sure[country].map((name) => ({ "@type": "BroadcastService", name, areaServed: country.toUpperCase() })));
  if (!services.length || game.status === "postponed" || hourUnknown(game) || isOver(game, now)) return [event];
  return [event, { "@type": "BroadcastEvent", name: titleOf(game), isLiveBroadcast: true, startDate: game.kickoffUtc, broadcastOfEvent: { "@id": `${link}#game` }, publishedOn: services }];
}
function planGame(rows, id, tongue2, now = /* @__PURE__ */ new Date()) {
  const [game] = gamesOf2(rows.filter((r) => String(r.fixture.id) === id));
  if (!game) return null;
  const { listings, seenFrom } = plan2([game], tongue2);
  const paths = inEach((l) => pathOf(game, l));
  const day = guideDay(game.kickoffUtc);
  return {
    path: paths[tongue2],
    listings,
    write: (found, site) => {
      const places = Object.fromEntries(COUNTRIES.map((c) => [c, seenFrom(c, found, ([seen]) => readPlace(seen, c))]));
      const order = ORDER[tongue2];
      speakFor(order[0], tongue2);
      const today = guideDay(now);
      const over = isOver(game, now);
      const ahead = !over && game.status !== "postponed";
      const first = onClock(game, 0);
      const lead = opening(game, now);
      const picture = `/api/game?id=${game.id}&as=png&l=${tongue2}&c=${order[0]}`;
      const link = site.address + paths[tongue2];
      const rounds = roundLine(game.round);
      const others = gamesOf2(rows, day).filter((g) => g.id !== game.id && !isOver(g, now)).sort((a, b) => Number(b.leagueId === game.leagueId) - Number(a.leagueId === game.leagueId)).slice(0, 8);
      const dayName = day === today ? t("Soccer on TV today") : t("Soccer on TV, {day}", { day: shortDay(day) });
      const dayLink = day < today ? ROOT[tongue2] : dayPath(day, today, tongue2);
      const body = `<nav class="trail" aria-label="${escape3(t("Where you are"))}"><a href="${dayLink}">${escape3(day < today ? t("Soccer on TV today") : dayName)}</a></nav>
<h1>${escape3(titleOf(game))}</h1>
<p class="kind">${escape3(kindOf(game))}</p>
<p class="lead">${escape3(lead)}${ahead ? ` ${escape3(places[order[0]].line)}` : ""}</p>
${ahead && rounds ? `<p>${escape3(rounds)}</p>
` : ""}${ahead ? `<h2>${escape3(t("Where to watch"))}</h2>
${order.map((c) => places[c].card).join("\n")}
<p class="small">${escape3(t("Prices are for the cheapest monthly plan with live soccer, as of {day}. Tax may be added.", { day: longDay(PRICES[order[0]].reviewedOn) }))}</p>
` : ""}${ahead && !hourUnknown(game) ? `<h2>${escape3(t("Kickoff time"))}</h2>
<div class="card"><table>
${CLOCKS[tongue2].map(([zone2, label]) => {
        const at = formatKickoff(game.kickoffUtc, zone2);
        return `<tr><th scope="row">${escape3(t(label))}</th><td><time datetime="${game.kickoffUtc}">${escape3(`${capital(at.day)}, ${at.clock}`)}</time></td></tr>`;
      }).join("\n")}
<tr id="own" hidden><th scope="row">${escape3(t("Your clock"))}</th><td><time datetime="${game.kickoffUtc}"></time></td></tr>
</table></div>
` : ""}<a class="cta" href="/game/${game.id}">${escape3(t("Open this game in Pitchside"))}</a>
<p class="small">${escape3(t("Pitchside shows every game of your teams, on your clock, and which of your apps has it."))}</p>
${others.length ? `<h2>${escape3(t("More games that day"))}</h2>
<ul class="more">${others.map((g) => `<li><a href="${pathOf(g, tongue2)}"><span>${escape3(titleOf(g))}</span><small>${escape3(`${clockLine(g)} \xB7 ${leagueName(g.leagueId)}`)}</small></a></li>`).join("")}</ul>
` : ""}`;
      const sure = Object.fromEntries(COUNTRIES.map((c) => [c, ahead ? places[c].sure : []]));
      const brief = order.filter((c) => places[c].brief).map((c) => t("In {place}: {channels}.", { place: said(BOOKS[c].place), channels: places[c].brief }));
      return sheet(
        {
          title: ahead ? t("{matchup}: TV channel and time, {day}", { matchup: titleOf(game), day: first.monthDay }) : titleOf(game),
          description: [lead, ...ahead ? brief : []].join(" "),
          paths,
          useful: ahead && COUNTRIES.some((c) => places[c].known),
          body,
          picture,
          script: ahead && !hourUnknown(game) ? OWN_CLOCK : void 0,
          data: [
            ...gameData(game, site, link, picture, sure, now),
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: t("Soccer on TV today"), item: site.address + ROOT[tongue2] },
                ...day > today ? [{ "@type": "ListItem", position: 2, name: dayName, item: `${site.address}${dayLink}` }] : [],
                { "@type": "ListItem", position: day > today ? 3 : 2, name: titleOf(game), item: link }
              ]
            }
          ]
        },
        site
      );
    }
  };
}
function lostPage(tongue2, site) {
  speakFor(ORDER[tongue2][0], tongue2);
  return sheet(
    {
      title: t("This game is not in our schedule"),
      description: t("It may have been called off, or the address may have a mistake."),
      paths: ROOT,
      useful: false,
      body: `<h1>${escape3(t("This game is not in our schedule"))}</h1>
<p class="lead">${escape3(t("It may have been called off, or the address may have a mistake."))}</p>
<a class="cta" href="${ROOT[tongue2]}">${escape3(t("Soccer on TV today"))}</a>`
    },
    site
  );
}
function sitemap(rows, today, days, site, now = /* @__PURE__ */ new Date()) {
  const last = later(today, days - 1);
  const shown = (game) => COUNTRIES.some((country) => {
    speakFor(country, "en");
    return accessFor(game, []).state !== "unknown";
  });
  const pages = Array.from({ length: days }, (_, i) => later(today, i)).map((day) => inEach((l) => dayPath(day, today, l)));
  for (const game of gamesOf2(rows)) {
    const day = guideDay(game.kickoffUtc);
    if (day < today || day > last || isOver(game, now) || game.status === "postponed" || !shown(game)) continue;
    pages.push(inEach((l) => pathOf(game, l)));
  }
  const link = (path) => escape3(site.address + path);
  const entry = (paths, tongue2) => `<url><loc>${link(paths[tongue2])}</loc>${LANGUAGES.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${link(paths[l])}"/>`).join("")}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.flatMap((paths) => LANGUAGES.map((l) => entry(paths, l))).join("\n")}
</urlset>
`;
}
export {
  ASLEEP_MS,
  COUNTRIES as COUNTRY_LIST,
  NOTE_KINDS,
  SWITCH_OF,
  claims,
  gameIdIn,
  gameOf,
  goalNote,
  gone,
  guideDay,
  guideRoot,
  isCountry,
  isLanguage,
  isVoice,
  isZone,
  languageOf,
  lineupsNote,
  listingsOf,
  liveState,
  look,
  lostPage,
  nameScore,
  outletsIn,
  planCalendar,
  planCard,
  planDay,
  planGame,
  planKickoffs,
  setFan,
  sitemap
};
