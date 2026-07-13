var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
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

// node_modules/react/cjs/react.production.min.js
var require_react_production_min = __commonJS({
  "node_modules/react/cjs/react.production.min.js"(exports) {
    "use strict";
    var l = Symbol.for("react.element");
    var n = Symbol.for("react.portal");
    var p = Symbol.for("react.fragment");
    var q = Symbol.for("react.strict_mode");
    var r2 = Symbol.for("react.profiler");
    var t = Symbol.for("react.provider");
    var u = Symbol.for("react.context");
    var v = Symbol.for("react.forward_ref");
    var w = Symbol.for("react.suspense");
    var x = Symbol.for("react.memo");
    var y = Symbol.for("react.lazy");
    var z = Symbol.iterator;
    function A(a) {
      if (null === a || "object" !== typeof a) return null;
      a = z && a[z] || a["@@iterator"];
      return "function" === typeof a ? a : null;
    }
    var B = { isMounted: function() {
      return false;
    }, enqueueForceUpdate: function() {
    }, enqueueReplaceState: function() {
    }, enqueueSetState: function() {
    } };
    var C = Object.assign;
    var D = {};
    function E(a, b, e) {
      this.props = a;
      this.context = b;
      this.refs = D;
      this.updater = e || B;
    }
    E.prototype.isReactComponent = {};
    E.prototype.setState = function(a, b) {
      if ("object" !== typeof a && "function" !== typeof a && null != a) throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
      this.updater.enqueueSetState(this, a, b, "setState");
    };
    E.prototype.forceUpdate = function(a) {
      this.updater.enqueueForceUpdate(this, a, "forceUpdate");
    };
    function F() {
    }
    F.prototype = E.prototype;
    function G(a, b, e) {
      this.props = a;
      this.context = b;
      this.refs = D;
      this.updater = e || B;
    }
    var H = G.prototype = new F();
    H.constructor = G;
    C(H, E.prototype);
    H.isPureReactComponent = true;
    var I = Array.isArray;
    var J = Object.prototype.hasOwnProperty;
    var K = { current: null };
    var L = { key: true, ref: true, __self: true, __source: true };
    function M(a, b, e) {
      var d, c = {}, k = null, h = null;
      if (null != b) for (d in void 0 !== b.ref && (h = b.ref), void 0 !== b.key && (k = "" + b.key), b) J.call(b, d) && !L.hasOwnProperty(d) && (c[d] = b[d]);
      var g = arguments.length - 2;
      if (1 === g) c.children = e;
      else if (1 < g) {
        for (var f = Array(g), m = 0; m < g; m++) f[m] = arguments[m + 2];
        c.children = f;
      }
      if (a && a.defaultProps) for (d in g = a.defaultProps, g) void 0 === c[d] && (c[d] = g[d]);
      return { $$typeof: l, type: a, key: k, ref: h, props: c, _owner: K.current };
    }
    function N(a, b) {
      return { $$typeof: l, type: a.type, key: b, ref: a.ref, props: a.props, _owner: a._owner };
    }
    function O(a) {
      return "object" === typeof a && null !== a && a.$$typeof === l;
    }
    function escape(a) {
      var b = { "=": "=0", ":": "=2" };
      return "$" + a.replace(/[=:]/g, function(a2) {
        return b[a2];
      });
    }
    var P = /\/+/g;
    function Q(a, b) {
      return "object" === typeof a && null !== a && null != a.key ? escape("" + a.key) : b.toString(36);
    }
    function R(a, b, e, d, c) {
      var k = typeof a;
      if ("undefined" === k || "boolean" === k) a = null;
      var h = false;
      if (null === a) h = true;
      else switch (k) {
        case "string":
        case "number":
          h = true;
          break;
        case "object":
          switch (a.$$typeof) {
            case l:
            case n:
              h = true;
          }
      }
      if (h) return h = a, c = c(h), a = "" === d ? "." + Q(h, 0) : d, I(c) ? (e = "", null != a && (e = a.replace(P, "$&/") + "/"), R(c, b, e, "", function(a2) {
        return a2;
      })) : null != c && (O(c) && (c = N(c, e + (!c.key || h && h.key === c.key ? "" : ("" + c.key).replace(P, "$&/") + "/") + a)), b.push(c)), 1;
      h = 0;
      d = "" === d ? "." : d + ":";
      if (I(a)) for (var g = 0; g < a.length; g++) {
        k = a[g];
        var f = d + Q(k, g);
        h += R(k, b, e, f, c);
      }
      else if (f = A(a), "function" === typeof f) for (a = f.call(a), g = 0; !(k = a.next()).done; ) k = k.value, f = d + Q(k, g++), h += R(k, b, e, f, c);
      else if ("object" === k) throw b = String(a), Error("Objects are not valid as a React child (found: " + ("[object Object]" === b ? "object with keys {" + Object.keys(a).join(", ") + "}" : b) + "). If you meant to render a collection of children, use an array instead.");
      return h;
    }
    function S(a, b, e) {
      if (null == a) return a;
      var d = [], c = 0;
      R(a, d, "", "", function(a2) {
        return b.call(e, a2, c++);
      });
      return d;
    }
    function T(a) {
      if (-1 === a._status) {
        var b = a._result;
        b = b();
        b.then(function(b2) {
          if (0 === a._status || -1 === a._status) a._status = 1, a._result = b2;
        }, function(b2) {
          if (0 === a._status || -1 === a._status) a._status = 2, a._result = b2;
        });
        -1 === a._status && (a._status = 0, a._result = b);
      }
      if (1 === a._status) return a._result.default;
      throw a._result;
    }
    var U = { current: null };
    var V = { transition: null };
    var W = { ReactCurrentDispatcher: U, ReactCurrentBatchConfig: V, ReactCurrentOwner: K };
    function X() {
      throw Error("act(...) is not supported in production builds of React.");
    }
    exports.Children = { map: S, forEach: function(a, b, e) {
      S(a, function() {
        b.apply(this, arguments);
      }, e);
    }, count: function(a) {
      var b = 0;
      S(a, function() {
        b++;
      });
      return b;
    }, toArray: function(a) {
      return S(a, function(a2) {
        return a2;
      }) || [];
    }, only: function(a) {
      if (!O(a)) throw Error("React.Children.only expected to receive a single React element child.");
      return a;
    } };
    exports.Component = E;
    exports.Fragment = p;
    exports.Profiler = r2;
    exports.PureComponent = G;
    exports.StrictMode = q;
    exports.Suspense = w;
    exports.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = W;
    exports.act = X;
    exports.cloneElement = function(a, b, e) {
      if (null === a || void 0 === a) throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + a + ".");
      var d = C({}, a.props), c = a.key, k = a.ref, h = a._owner;
      if (null != b) {
        void 0 !== b.ref && (k = b.ref, h = K.current);
        void 0 !== b.key && (c = "" + b.key);
        if (a.type && a.type.defaultProps) var g = a.type.defaultProps;
        for (f in b) J.call(b, f) && !L.hasOwnProperty(f) && (d[f] = void 0 === b[f] && void 0 !== g ? g[f] : b[f]);
      }
      var f = arguments.length - 2;
      if (1 === f) d.children = e;
      else if (1 < f) {
        g = Array(f);
        for (var m = 0; m < f; m++) g[m] = arguments[m + 2];
        d.children = g;
      }
      return { $$typeof: l, type: a.type, key: c, ref: k, props: d, _owner: h };
    };
    exports.createContext = function(a) {
      a = { $$typeof: u, _currentValue: a, _currentValue2: a, _threadCount: 0, Provider: null, Consumer: null, _defaultValue: null, _globalName: null };
      a.Provider = { $$typeof: t, _context: a };
      return a.Consumer = a;
    };
    exports.createElement = M;
    exports.createFactory = function(a) {
      var b = M.bind(null, a);
      b.type = a;
      return b;
    };
    exports.createRef = function() {
      return { current: null };
    };
    exports.forwardRef = function(a) {
      return { $$typeof: v, render: a };
    };
    exports.isValidElement = O;
    exports.lazy = function(a) {
      return { $$typeof: y, _payload: { _status: -1, _result: a }, _init: T };
    };
    exports.memo = function(a, b) {
      return { $$typeof: x, type: a, compare: void 0 === b ? null : b };
    };
    exports.startTransition = function(a) {
      var b = V.transition;
      V.transition = {};
      try {
        a();
      } finally {
        V.transition = b;
      }
    };
    exports.unstable_act = X;
    exports.useCallback = function(a, b) {
      return U.current.useCallback(a, b);
    };
    exports.useContext = function(a) {
      return U.current.useContext(a);
    };
    exports.useDebugValue = function() {
    };
    exports.useDeferredValue = function(a) {
      return U.current.useDeferredValue(a);
    };
    exports.useEffect = function(a, b) {
      return U.current.useEffect(a, b);
    };
    exports.useId = function() {
      return U.current.useId();
    };
    exports.useImperativeHandle = function(a, b, e) {
      return U.current.useImperativeHandle(a, b, e);
    };
    exports.useInsertionEffect = function(a, b) {
      return U.current.useInsertionEffect(a, b);
    };
    exports.useLayoutEffect = function(a, b) {
      return U.current.useLayoutEffect(a, b);
    };
    exports.useMemo = function(a, b) {
      return U.current.useMemo(a, b);
    };
    exports.useReducer = function(a, b, e) {
      return U.current.useReducer(a, b, e);
    };
    exports.useRef = function(a) {
      return U.current.useRef(a);
    };
    exports.useState = function(a) {
      return U.current.useState(a);
    };
    exports.useSyncExternalStore = function(a, b, e) {
      return U.current.useSyncExternalStore(a, b, e);
    };
    exports.useTransition = function() {
      return U.current.useTransition();
    };
    exports.version = "18.3.1";
  }
});

// node_modules/react/index.js
var require_react = __commonJS({
  "node_modules/react/index.js"(exports, module) {
    "use strict";
    if (true) {
      module.exports = require_react_production_min();
    } else {
      module.exports = null;
    }
  }
});

// node_modules/react-dom/cjs/react-dom-server-legacy.browser.production.min.js
var require_react_dom_server_legacy_browser_production_min = __commonJS({
  "node_modules/react-dom/cjs/react-dom-server-legacy.browser.production.min.js"(exports) {
    "use strict";
    var aa = require_react();
    function l(a) {
      for (var b = "https://reactjs.org/docs/error-decoder.html?invariant=" + a, c = 1; c < arguments.length; c++) b += "&args[]=" + encodeURIComponent(arguments[c]);
      return "Minified React error #" + a + "; visit " + b + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
    }
    var p = Object.prototype.hasOwnProperty;
    var fa = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/;
    var ha = {};
    var ia = {};
    function ja(a) {
      if (p.call(ia, a)) return true;
      if (p.call(ha, a)) return false;
      if (fa.test(a)) return ia[a] = true;
      ha[a] = true;
      return false;
    }
    function r2(a, b, c, d, f, e, g) {
      this.acceptsBooleans = 2 === b || 3 === b || 4 === b;
      this.attributeName = d;
      this.attributeNamespace = f;
      this.mustUseProperty = c;
      this.propertyName = a;
      this.type = b;
      this.sanitizeURL = e;
      this.removeEmptyString = g;
    }
    var t = {};
    "children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(a) {
      t[a] = new r2(a, 0, false, a, null, false, false);
    });
    [["acceptCharset", "accept-charset"], ["className", "class"], ["htmlFor", "for"], ["httpEquiv", "http-equiv"]].forEach(function(a) {
      var b = a[0];
      t[b] = new r2(b, 1, false, a[1], null, false, false);
    });
    ["contentEditable", "draggable", "spellCheck", "value"].forEach(function(a) {
      t[a] = new r2(a, 2, false, a.toLowerCase(), null, false, false);
    });
    ["autoReverse", "externalResourcesRequired", "focusable", "preserveAlpha"].forEach(function(a) {
      t[a] = new r2(a, 2, false, a, null, false, false);
    });
    "allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(a) {
      t[a] = new r2(a, 3, false, a.toLowerCase(), null, false, false);
    });
    ["checked", "multiple", "muted", "selected"].forEach(function(a) {
      t[a] = new r2(a, 3, true, a, null, false, false);
    });
    ["capture", "download"].forEach(function(a) {
      t[a] = new r2(a, 4, false, a, null, false, false);
    });
    ["cols", "rows", "size", "span"].forEach(function(a) {
      t[a] = new r2(a, 6, false, a, null, false, false);
    });
    ["rowSpan", "start"].forEach(function(a) {
      t[a] = new r2(a, 5, false, a.toLowerCase(), null, false, false);
    });
    var ka = /[\-:]([a-z])/g;
    function la(a) {
      return a[1].toUpperCase();
    }
    "accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(a) {
      var b = a.replace(
        ka,
        la
      );
      t[b] = new r2(b, 1, false, a, null, false, false);
    });
    "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(a) {
      var b = a.replace(ka, la);
      t[b] = new r2(b, 1, false, a, "http://www.w3.org/1999/xlink", false, false);
    });
    ["xml:base", "xml:lang", "xml:space"].forEach(function(a) {
      var b = a.replace(ka, la);
      t[b] = new r2(b, 1, false, a, "http://www.w3.org/XML/1998/namespace", false, false);
    });
    ["tabIndex", "crossOrigin"].forEach(function(a) {
      t[a] = new r2(a, 1, false, a.toLowerCase(), null, false, false);
    });
    t.xlinkHref = new r2("xlinkHref", 1, false, "xlink:href", "http://www.w3.org/1999/xlink", true, false);
    ["src", "href", "action", "formAction"].forEach(function(a) {
      t[a] = new r2(a, 1, false, a.toLowerCase(), null, true, true);
    });
    var u = {
      animationIterationCount: true,
      aspectRatio: true,
      borderImageOutset: true,
      borderImageSlice: true,
      borderImageWidth: true,
      boxFlex: true,
      boxFlexGroup: true,
      boxOrdinalGroup: true,
      columnCount: true,
      columns: true,
      flex: true,
      flexGrow: true,
      flexPositive: true,
      flexShrink: true,
      flexNegative: true,
      flexOrder: true,
      gridArea: true,
      gridRow: true,
      gridRowEnd: true,
      gridRowSpan: true,
      gridRowStart: true,
      gridColumn: true,
      gridColumnEnd: true,
      gridColumnSpan: true,
      gridColumnStart: true,
      fontWeight: true,
      lineClamp: true,
      lineHeight: true,
      opacity: true,
      order: true,
      orphans: true,
      tabSize: true,
      widows: true,
      zIndex: true,
      zoom: true,
      fillOpacity: true,
      floodOpacity: true,
      stopOpacity: true,
      strokeDasharray: true,
      strokeDashoffset: true,
      strokeMiterlimit: true,
      strokeOpacity: true,
      strokeWidth: true
    };
    var ma = ["Webkit", "ms", "Moz", "O"];
    Object.keys(u).forEach(function(a) {
      ma.forEach(function(b) {
        b = b + a.charAt(0).toUpperCase() + a.substring(1);
        u[b] = u[a];
      });
    });
    var na = /["'&<>]/;
    function v(a) {
      if ("boolean" === typeof a || "number" === typeof a) return "" + a;
      a = "" + a;
      var b = na.exec(a);
      if (b) {
        var c = "", d, f = 0;
        for (d = b.index; d < a.length; d++) {
          switch (a.charCodeAt(d)) {
            case 34:
              b = "&quot;";
              break;
            case 38:
              b = "&amp;";
              break;
            case 39:
              b = "&#x27;";
              break;
            case 60:
              b = "&lt;";
              break;
            case 62:
              b = "&gt;";
              break;
            default:
              continue;
          }
          f !== d && (c += a.substring(f, d));
          f = d + 1;
          c += b;
        }
        a = f !== d ? c + a.substring(f, d) : c;
      }
      return a;
    }
    var oa = /([A-Z])/g;
    var pa = /^ms-/;
    var qa = Array.isArray;
    function w(a, b) {
      return { insertionMode: a, selectedValue: b };
    }
    function ra(a, b, c) {
      switch (b) {
        case "select":
          return w(1, null != c.value ? c.value : c.defaultValue);
        case "svg":
          return w(2, null);
        case "math":
          return w(3, null);
        case "foreignObject":
          return w(1, null);
        case "table":
          return w(4, null);
        case "thead":
        case "tbody":
        case "tfoot":
          return w(5, null);
        case "colgroup":
          return w(7, null);
        case "tr":
          return w(6, null);
      }
      return 4 <= a.insertionMode || 0 === a.insertionMode ? w(1, null) : a;
    }
    var sa = /* @__PURE__ */ new Map();
    function ta(a, b, c) {
      if ("object" !== typeof c) throw Error(l(62));
      b = true;
      for (var d in c) if (p.call(c, d)) {
        var f = c[d];
        if (null != f && "boolean" !== typeof f && "" !== f) {
          if (0 === d.indexOf("--")) {
            var e = v(d);
            f = v(("" + f).trim());
          } else {
            e = d;
            var g = sa.get(e);
            void 0 !== g ? e = g : (g = v(e.replace(oa, "-$1").toLowerCase().replace(pa, "-ms-")), sa.set(e, g), e = g);
            f = "number" === typeof f ? 0 === f || p.call(u, d) ? "" + f : f + "px" : v(("" + f).trim());
          }
          b ? (b = false, a.push(' style="', e, ":", f)) : a.push(";", e, ":", f);
        }
      }
      b || a.push('"');
    }
    function x(a, b, c, d) {
      switch (c) {
        case "style":
          ta(a, b, d);
          return;
        case "defaultValue":
        case "defaultChecked":
        case "innerHTML":
        case "suppressContentEditableWarning":
        case "suppressHydrationWarning":
          return;
      }
      if (!(2 < c.length) || "o" !== c[0] && "O" !== c[0] || "n" !== c[1] && "N" !== c[1]) {
        if (b = t.hasOwnProperty(c) ? t[c] : null, null !== b) {
          switch (typeof d) {
            case "function":
            case "symbol":
              return;
            case "boolean":
              if (!b.acceptsBooleans) return;
          }
          c = b.attributeName;
          switch (b.type) {
            case 3:
              d && a.push(" ", c, '=""');
              break;
            case 4:
              true === d ? a.push(" ", c, '=""') : false !== d && a.push(" ", c, '="', v(d), '"');
              break;
            case 5:
              isNaN(d) || a.push(" ", c, '="', v(d), '"');
              break;
            case 6:
              !isNaN(d) && 1 <= d && a.push(" ", c, '="', v(d), '"');
              break;
            default:
              b.sanitizeURL && (d = "" + d), a.push(" ", c, '="', v(d), '"');
          }
        } else if (ja(c)) {
          switch (typeof d) {
            case "function":
            case "symbol":
              return;
            case "boolean":
              if (b = c.toLowerCase().slice(0, 5), "data-" !== b && "aria-" !== b) return;
          }
          a.push(" ", c, '="', v(d), '"');
        }
      }
    }
    function y(a, b, c) {
      if (null != b) {
        if (null != c) throw Error(l(60));
        if ("object" !== typeof b || !("__html" in b)) throw Error(l(61));
        b = b.__html;
        null !== b && void 0 !== b && a.push("" + b);
      }
    }
    function ua(a) {
      var b = "";
      aa.Children.forEach(a, function(a2) {
        null != a2 && (b += a2);
      });
      return b;
    }
    function va(a, b, c, d) {
      a.push(A(c));
      var f = c = null, e;
      for (e in b) if (p.call(b, e)) {
        var g = b[e];
        if (null != g) switch (e) {
          case "children":
            c = g;
            break;
          case "dangerouslySetInnerHTML":
            f = g;
            break;
          default:
            x(a, d, e, g);
        }
      }
      a.push(">");
      y(a, f, c);
      return "string" === typeof c ? (a.push(v(c)), null) : c;
    }
    var wa = /^[a-zA-Z][a-zA-Z:_\.\-\d]*$/;
    var xa = /* @__PURE__ */ new Map();
    function A(a) {
      var b = xa.get(a);
      if (void 0 === b) {
        if (!wa.test(a)) throw Error(l(65, a));
        b = "<" + a;
        xa.set(a, b);
      }
      return b;
    }
    function ya(a, b, c, d, f) {
      switch (b) {
        case "select":
          a.push(A("select"));
          var e = null, g = null;
          for (n in c) if (p.call(c, n)) {
            var h = c[n];
            if (null != h) switch (n) {
              case "children":
                e = h;
                break;
              case "dangerouslySetInnerHTML":
                g = h;
                break;
              case "defaultValue":
              case "value":
                break;
              default:
                x(a, d, n, h);
            }
          }
          a.push(">");
          y(a, g, e);
          return e;
        case "option":
          g = f.selectedValue;
          a.push(A("option"));
          var k = h = null, m = null;
          var n = null;
          for (e in c) if (p.call(c, e)) {
            var q = c[e];
            if (null != q) switch (e) {
              case "children":
                h = q;
                break;
              case "selected":
                m = q;
                break;
              case "dangerouslySetInnerHTML":
                n = q;
                break;
              case "value":
                k = q;
              default:
                x(a, d, e, q);
            }
          }
          if (null != g) if (c = null !== k ? "" + k : ua(h), qa(g)) for (d = 0; d < g.length; d++) {
            if ("" + g[d] === c) {
              a.push(' selected=""');
              break;
            }
          }
          else "" + g === c && a.push(' selected=""');
          else m && a.push(' selected=""');
          a.push(">");
          y(a, n, h);
          return h;
        case "textarea":
          a.push(A("textarea"));
          n = g = e = null;
          for (h in c) if (p.call(c, h) && (k = c[h], null != k)) switch (h) {
            case "children":
              n = k;
              break;
            case "value":
              e = k;
              break;
            case "defaultValue":
              g = k;
              break;
            case "dangerouslySetInnerHTML":
              throw Error(l(91));
            default:
              x(
                a,
                d,
                h,
                k
              );
          }
          null === e && null !== g && (e = g);
          a.push(">");
          if (null != n) {
            if (null != e) throw Error(l(92));
            if (qa(n) && 1 < n.length) throw Error(l(93));
            e = "" + n;
          }
          "string" === typeof e && "\n" === e[0] && a.push("\n");
          null !== e && a.push(v("" + e));
          return null;
        case "input":
          a.push(A("input"));
          k = n = h = e = null;
          for (g in c) if (p.call(c, g) && (m = c[g], null != m)) switch (g) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error(l(399, "input"));
            case "defaultChecked":
              k = m;
              break;
            case "defaultValue":
              h = m;
              break;
            case "checked":
              n = m;
              break;
            case "value":
              e = m;
              break;
            default:
              x(a, d, g, m);
          }
          null !== n ? x(a, d, "checked", n) : null !== k && x(a, d, "checked", k);
          null !== e ? x(a, d, "value", e) : null !== h && x(a, d, "value", h);
          a.push("/>");
          return null;
        case "menuitem":
          a.push(A("menuitem"));
          for (var C in c) if (p.call(c, C) && (e = c[C], null != e)) switch (C) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error(l(400));
            default:
              x(a, d, C, e);
          }
          a.push(">");
          return null;
        case "title":
          a.push(A("title"));
          e = null;
          for (q in c) if (p.call(c, q) && (g = c[q], null != g)) switch (q) {
            case "children":
              e = g;
              break;
            case "dangerouslySetInnerHTML":
              throw Error(l(434));
            default:
              x(a, d, q, g);
          }
          a.push(">");
          return e;
        case "listing":
        case "pre":
          a.push(A(b));
          g = e = null;
          for (k in c) if (p.call(c, k) && (h = c[k], null != h)) switch (k) {
            case "children":
              e = h;
              break;
            case "dangerouslySetInnerHTML":
              g = h;
              break;
            default:
              x(a, d, k, h);
          }
          a.push(">");
          if (null != g) {
            if (null != e) throw Error(l(60));
            if ("object" !== typeof g || !("__html" in g)) throw Error(l(61));
            c = g.__html;
            null !== c && void 0 !== c && ("string" === typeof c && 0 < c.length && "\n" === c[0] ? a.push("\n", c) : a.push("" + c));
          }
          "string" === typeof e && "\n" === e[0] && a.push("\n");
          return e;
        case "area":
        case "base":
        case "br":
        case "col":
        case "embed":
        case "hr":
        case "img":
        case "keygen":
        case "link":
        case "meta":
        case "param":
        case "source":
        case "track":
        case "wbr":
          a.push(A(b));
          for (var D in c) if (p.call(c, D) && (e = c[D], null != e)) switch (D) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error(l(399, b));
            default:
              x(a, d, D, e);
          }
          a.push("/>");
          return null;
        case "annotation-xml":
        case "color-profile":
        case "font-face":
        case "font-face-src":
        case "font-face-uri":
        case "font-face-format":
        case "font-face-name":
        case "missing-glyph":
          return va(
            a,
            c,
            b,
            d
          );
        case "html":
          return 0 === f.insertionMode && a.push("<!DOCTYPE html>"), va(a, c, b, d);
        default:
          if (-1 === b.indexOf("-") && "string" !== typeof c.is) return va(a, c, b, d);
          a.push(A(b));
          g = e = null;
          for (m in c) if (p.call(c, m) && (h = c[m], null != h)) switch (m) {
            case "children":
              e = h;
              break;
            case "dangerouslySetInnerHTML":
              g = h;
              break;
            case "style":
              ta(a, d, h);
              break;
            case "suppressContentEditableWarning":
            case "suppressHydrationWarning":
              break;
            default:
              ja(m) && "function" !== typeof h && "symbol" !== typeof h && a.push(" ", m, '="', v(h), '"');
          }
          a.push(">");
          y(a, g, e);
          return e;
      }
    }
    function za(a, b, c) {
      a.push('<!--$?--><template id="');
      if (null === c) throw Error(l(395));
      a.push(c);
      return a.push('"></template>');
    }
    function Aa(a, b, c, d) {
      switch (c.insertionMode) {
        case 0:
        case 1:
          return a.push('<div hidden id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 2:
          return a.push('<svg aria-hidden="true" style="display:none" id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 3:
          return a.push('<math aria-hidden="true" style="display:none" id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 4:
          return a.push('<table hidden id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 5:
          return a.push('<table hidden><tbody id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 6:
          return a.push('<table hidden><tr id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 7:
          return a.push('<table hidden><colgroup id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        default:
          throw Error(l(397));
      }
    }
    function Ba(a, b) {
      switch (b.insertionMode) {
        case 0:
        case 1:
          return a.push("</div>");
        case 2:
          return a.push("</svg>");
        case 3:
          return a.push("</math>");
        case 4:
          return a.push("</table>");
        case 5:
          return a.push("</tbody></table>");
        case 6:
          return a.push("</tr></table>");
        case 7:
          return a.push("</colgroup></table>");
        default:
          throw Error(l(397));
      }
    }
    var Ca = /[<\u2028\u2029]/g;
    function Da(a) {
      return JSON.stringify(a).replace(Ca, function(a2) {
        switch (a2) {
          case "<":
            return "\\u003c";
          case "\u2028":
            return "\\u2028";
          case "\u2029":
            return "\\u2029";
          default:
            throw Error("escapeJSStringsForInstructionScripts encountered a match it does not know how to replace. this means the match regex and the replacement characters are no longer in sync. This is a bug in React");
        }
      });
    }
    function Ea(a, b) {
      b = void 0 === b ? "" : b;
      return { bootstrapChunks: [], startInlineScript: "<script>", placeholderPrefix: b + "P:", segmentPrefix: b + "S:", boundaryPrefix: b + "B:", idPrefix: b, nextSuspenseID: 0, sentCompleteSegmentFunction: false, sentCompleteBoundaryFunction: false, sentClientRenderFunction: false, generateStaticMarkup: a };
    }
    function Fa(a, b, c, d) {
      if (c.generateStaticMarkup) return a.push(v(b)), false;
      "" === b ? a = d : (d && a.push("<!-- -->"), a.push(v(b)), a = true);
      return a;
    }
    var B = Object.assign;
    var Ga = Symbol.for("react.element");
    var Ha = Symbol.for("react.portal");
    var Ia = Symbol.for("react.fragment");
    var Ja = Symbol.for("react.strict_mode");
    var Ka = Symbol.for("react.profiler");
    var La = Symbol.for("react.provider");
    var Ma = Symbol.for("react.context");
    var Na = Symbol.for("react.forward_ref");
    var Oa = Symbol.for("react.suspense");
    var Pa = Symbol.for("react.suspense_list");
    var Qa = Symbol.for("react.memo");
    var Ra = Symbol.for("react.lazy");
    var Sa = Symbol.for("react.scope");
    var Ta = Symbol.for("react.debug_trace_mode");
    var Ua = Symbol.for("react.legacy_hidden");
    var Va = Symbol.for("react.default_value");
    var Wa = Symbol.iterator;
    function Xa(a) {
      if (null == a) return null;
      if ("function" === typeof a) return a.displayName || a.name || null;
      if ("string" === typeof a) return a;
      switch (a) {
        case Ia:
          return "Fragment";
        case Ha:
          return "Portal";
        case Ka:
          return "Profiler";
        case Ja:
          return "StrictMode";
        case Oa:
          return "Suspense";
        case Pa:
          return "SuspenseList";
      }
      if ("object" === typeof a) switch (a.$$typeof) {
        case Ma:
          return (a.displayName || "Context") + ".Consumer";
        case La:
          return (a._context.displayName || "Context") + ".Provider";
        case Na:
          var b = a.render;
          a = a.displayName;
          a || (a = b.displayName || b.name || "", a = "" !== a ? "ForwardRef(" + a + ")" : "ForwardRef");
          return a;
        case Qa:
          return b = a.displayName || null, null !== b ? b : Xa(a.type) || "Memo";
        case Ra:
          b = a._payload;
          a = a._init;
          try {
            return Xa(a(b));
          } catch (c) {
          }
      }
      return null;
    }
    var Ya = {};
    function Za(a, b) {
      a = a.contextTypes;
      if (!a) return Ya;
      var c = {}, d;
      for (d in a) c[d] = b[d];
      return c;
    }
    var E = null;
    function F(a, b) {
      if (a !== b) {
        a.context._currentValue2 = a.parentValue;
        a = a.parent;
        var c = b.parent;
        if (null === a) {
          if (null !== c) throw Error(l(401));
        } else {
          if (null === c) throw Error(l(401));
          F(a, c);
        }
        b.context._currentValue2 = b.value;
      }
    }
    function $a(a) {
      a.context._currentValue2 = a.parentValue;
      a = a.parent;
      null !== a && $a(a);
    }
    function ab(a) {
      var b = a.parent;
      null !== b && ab(b);
      a.context._currentValue2 = a.value;
    }
    function bb(a, b) {
      a.context._currentValue2 = a.parentValue;
      a = a.parent;
      if (null === a) throw Error(l(402));
      a.depth === b.depth ? F(a, b) : bb(a, b);
    }
    function cb(a, b) {
      var c = b.parent;
      if (null === c) throw Error(l(402));
      a.depth === c.depth ? F(a, c) : cb(a, c);
      b.context._currentValue2 = b.value;
    }
    function G(a) {
      var b = E;
      b !== a && (null === b ? ab(a) : null === a ? $a(b) : b.depth === a.depth ? F(b, a) : b.depth > a.depth ? bb(b, a) : cb(b, a), E = a);
    }
    var db = { isMounted: function() {
      return false;
    }, enqueueSetState: function(a, b) {
      a = a._reactInternals;
      null !== a.queue && a.queue.push(b);
    }, enqueueReplaceState: function(a, b) {
      a = a._reactInternals;
      a.replace = true;
      a.queue = [b];
    }, enqueueForceUpdate: function() {
    } };
    function eb(a, b, c, d) {
      var f = void 0 !== a.state ? a.state : null;
      a.updater = db;
      a.props = c;
      a.state = f;
      var e = { queue: [], replace: false };
      a._reactInternals = e;
      var g = b.contextType;
      a.context = "object" === typeof g && null !== g ? g._currentValue2 : d;
      g = b.getDerivedStateFromProps;
      "function" === typeof g && (g = g(c, f), f = null === g || void 0 === g ? f : B({}, f, g), a.state = f);
      if ("function" !== typeof b.getDerivedStateFromProps && "function" !== typeof a.getSnapshotBeforeUpdate && ("function" === typeof a.UNSAFE_componentWillMount || "function" === typeof a.componentWillMount)) if (b = a.state, "function" === typeof a.componentWillMount && a.componentWillMount(), "function" === typeof a.UNSAFE_componentWillMount && a.UNSAFE_componentWillMount(), b !== a.state && db.enqueueReplaceState(a, a.state, null), null !== e.queue && 0 < e.queue.length) if (b = e.queue, g = e.replace, e.queue = null, e.replace = false, g && 1 === b.length) a.state = b[0];
      else {
        e = g ? b[0] : a.state;
        f = true;
        for (g = g ? 1 : 0; g < b.length; g++) {
          var h = b[g];
          h = "function" === typeof h ? h.call(a, e, c, d) : h;
          null != h && (f ? (f = false, e = B({}, e, h)) : B(e, h));
        }
        a.state = e;
      }
      else e.queue = null;
    }
    var fb = { id: 1, overflow: "" };
    function gb(a, b, c) {
      var d = a.id;
      a = a.overflow;
      var f = 32 - H(d) - 1;
      d &= ~(1 << f);
      c += 1;
      var e = 32 - H(b) + f;
      if (30 < e) {
        var g = f - f % 5;
        e = (d & (1 << g) - 1).toString(32);
        d >>= g;
        f -= g;
        return { id: 1 << 32 - H(b) + f | c << f | d, overflow: e + a };
      }
      return { id: 1 << e | c << f | d, overflow: a };
    }
    var H = Math.clz32 ? Math.clz32 : hb;
    var ib = Math.log;
    var jb = Math.LN2;
    function hb(a) {
      a >>>= 0;
      return 0 === a ? 32 : 31 - (ib(a) / jb | 0) | 0;
    }
    function kb(a, b) {
      return a === b && (0 !== a || 1 / a === 1 / b) || a !== a && b !== b;
    }
    var lb = "function" === typeof Object.is ? Object.is : kb;
    var I = null;
    var ob = null;
    var J = null;
    var K = null;
    var L = false;
    var M = false;
    var N = 0;
    var O = null;
    var P = 0;
    function Q() {
      if (null === I) throw Error(l(321));
      return I;
    }
    function pb() {
      if (0 < P) throw Error(l(312));
      return { memoizedState: null, queue: null, next: null };
    }
    function qb() {
      null === K ? null === J ? (L = false, J = K = pb()) : (L = true, K = J) : null === K.next ? (L = false, K = K.next = pb()) : (L = true, K = K.next);
      return K;
    }
    function rb() {
      ob = I = null;
      M = false;
      J = null;
      P = 0;
      K = O = null;
    }
    function sb(a, b) {
      return "function" === typeof b ? b(a) : b;
    }
    function tb(a, b, c) {
      I = Q();
      K = qb();
      if (L) {
        var d = K.queue;
        b = d.dispatch;
        if (null !== O && (c = O.get(d), void 0 !== c)) {
          O.delete(d);
          d = K.memoizedState;
          do
            d = a(d, c.action), c = c.next;
          while (null !== c);
          K.memoizedState = d;
          return [d, b];
        }
        return [K.memoizedState, b];
      }
      a = a === sb ? "function" === typeof b ? b() : b : void 0 !== c ? c(b) : b;
      K.memoizedState = a;
      a = K.queue = { last: null, dispatch: null };
      a = a.dispatch = ub.bind(null, I, a);
      return [K.memoizedState, a];
    }
    function vb(a, b) {
      I = Q();
      K = qb();
      b = void 0 === b ? null : b;
      if (null !== K) {
        var c = K.memoizedState;
        if (null !== c && null !== b) {
          var d = c[1];
          a: if (null === d) d = false;
          else {
            for (var f = 0; f < d.length && f < b.length; f++) if (!lb(b[f], d[f])) {
              d = false;
              break a;
            }
            d = true;
          }
          if (d) return c[0];
        }
      }
      a = a();
      K.memoizedState = [a, b];
      return a;
    }
    function ub(a, b, c) {
      if (25 <= P) throw Error(l(301));
      if (a === I) if (M = true, a = { action: c, next: null }, null === O && (O = /* @__PURE__ */ new Map()), c = O.get(b), void 0 === c) O.set(b, a);
      else {
        for (b = c; null !== b.next; ) b = b.next;
        b.next = a;
      }
    }
    function wb() {
      throw Error(l(394));
    }
    function R() {
    }
    var xb = { readContext: function(a) {
      return a._currentValue2;
    }, useContext: function(a) {
      Q();
      return a._currentValue2;
    }, useMemo: vb, useReducer: tb, useRef: function(a) {
      I = Q();
      K = qb();
      var b = K.memoizedState;
      return null === b ? (a = { current: a }, K.memoizedState = a) : b;
    }, useState: function(a) {
      return tb(sb, a);
    }, useInsertionEffect: R, useLayoutEffect: function() {
    }, useCallback: function(a, b) {
      return vb(function() {
        return a;
      }, b);
    }, useImperativeHandle: R, useEffect: R, useDebugValue: R, useDeferredValue: function(a) {
      Q();
      return a;
    }, useTransition: function() {
      Q();
      return [
        false,
        wb
      ];
    }, useId: function() {
      var a = ob.treeContext;
      var b = a.overflow;
      a = a.id;
      a = (a & ~(1 << 32 - H(a) - 1)).toString(32) + b;
      var c = S;
      if (null === c) throw Error(l(404));
      b = N++;
      a = ":" + c.idPrefix + "R" + a;
      0 < b && (a += "H" + b.toString(32));
      return a + ":";
    }, useMutableSource: function(a, b) {
      Q();
      return b(a._source);
    }, useSyncExternalStore: function(a, b, c) {
      if (void 0 === c) throw Error(l(407));
      return c();
    } };
    var S = null;
    var yb = aa.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
    function zb(a) {
      console.error(a);
      return null;
    }
    function T() {
    }
    function Ab(a, b, c, d, f, e, g, h, k) {
      var m = [], n = /* @__PURE__ */ new Set();
      b = { destination: null, responseState: b, progressiveChunkSize: void 0 === d ? 12800 : d, status: 0, fatalError: null, nextSegmentId: 0, allPendingTasks: 0, pendingRootTasks: 0, completedRootSegment: null, abortableTasks: n, pingedTasks: m, clientRenderedBoundaries: [], completedBoundaries: [], partialBoundaries: [], onError: void 0 === f ? zb : f, onAllReady: void 0 === e ? T : e, onShellReady: void 0 === g ? T : g, onShellError: void 0 === h ? T : h, onFatalError: void 0 === k ? T : k };
      c = U(b, 0, null, c, false, false);
      c.parentFlushed = true;
      a = Bb(b, a, null, c, n, Ya, null, fb);
      m.push(a);
      return b;
    }
    function Bb(a, b, c, d, f, e, g, h) {
      a.allPendingTasks++;
      null === c ? a.pendingRootTasks++ : c.pendingTasks++;
      var k = { node: b, ping: function() {
        var b2 = a.pingedTasks;
        b2.push(k);
        1 === b2.length && Cb(a);
      }, blockedBoundary: c, blockedSegment: d, abortSet: f, legacyContext: e, context: g, treeContext: h };
      f.add(k);
      return k;
    }
    function U(a, b, c, d, f, e) {
      return { status: 0, id: -1, index: b, parentFlushed: false, chunks: [], children: [], formatContext: d, boundary: c, lastPushedText: f, textEmbedded: e };
    }
    function V(a, b) {
      a = a.onError(b);
      if (null != a && "string" !== typeof a) throw Error('onError returned something with a type other than "string". onError should return a string and may return null or undefined but must not return anything else. It received something of type "' + typeof a + '" instead');
      return a;
    }
    function W(a, b) {
      var c = a.onShellError;
      c(b);
      c = a.onFatalError;
      c(b);
      null !== a.destination ? (a.status = 2, a.destination.destroy(b)) : (a.status = 1, a.fatalError = b);
    }
    function Db(a, b, c, d, f) {
      I = {};
      ob = b;
      N = 0;
      for (a = c(d, f); M; ) M = false, N = 0, P += 1, K = null, a = c(d, f);
      rb();
      return a;
    }
    function Eb(a, b, c, d) {
      var f = c.render(), e = d.childContextTypes;
      if (null !== e && void 0 !== e) {
        var g = b.legacyContext;
        if ("function" !== typeof c.getChildContext) d = g;
        else {
          c = c.getChildContext();
          for (var h in c) if (!(h in e)) throw Error(l(108, Xa(d) || "Unknown", h));
          d = B({}, g, c);
        }
        b.legacyContext = d;
        X(a, b, f);
        b.legacyContext = g;
      } else X(a, b, f);
    }
    function Fb(a, b) {
      if (a && a.defaultProps) {
        b = B({}, b);
        a = a.defaultProps;
        for (var c in a) void 0 === b[c] && (b[c] = a[c]);
        return b;
      }
      return b;
    }
    function Gb(a, b, c, d, f) {
      if ("function" === typeof c) if (c.prototype && c.prototype.isReactComponent) {
        f = Za(c, b.legacyContext);
        var e = c.contextType;
        e = new c(d, "object" === typeof e && null !== e ? e._currentValue2 : f);
        eb(e, c, d, f);
        Eb(a, b, e, c);
      } else {
        e = Za(c, b.legacyContext);
        f = Db(a, b, c, d, e);
        var g = 0 !== N;
        if ("object" === typeof f && null !== f && "function" === typeof f.render && void 0 === f.$$typeof) eb(f, c, d, e), Eb(a, b, f, c);
        else if (g) {
          d = b.treeContext;
          b.treeContext = gb(d, 1, 0);
          try {
            X(a, b, f);
          } finally {
            b.treeContext = d;
          }
        } else X(a, b, f);
      }
      else if ("string" === typeof c) {
        f = b.blockedSegment;
        e = ya(f.chunks, c, d, a.responseState, f.formatContext);
        f.lastPushedText = false;
        g = f.formatContext;
        f.formatContext = ra(g, c, d);
        Hb(a, b, e);
        f.formatContext = g;
        switch (c) {
          case "area":
          case "base":
          case "br":
          case "col":
          case "embed":
          case "hr":
          case "img":
          case "input":
          case "keygen":
          case "link":
          case "meta":
          case "param":
          case "source":
          case "track":
          case "wbr":
            break;
          default:
            f.chunks.push("</", c, ">");
        }
        f.lastPushedText = false;
      } else {
        switch (c) {
          case Ua:
          case Ta:
          case Ja:
          case Ka:
          case Ia:
            X(a, b, d.children);
            return;
          case Pa:
            X(a, b, d.children);
            return;
          case Sa:
            throw Error(l(343));
          case Oa:
            a: {
              c = b.blockedBoundary;
              f = b.blockedSegment;
              e = d.fallback;
              d = d.children;
              g = /* @__PURE__ */ new Set();
              var h = { id: null, rootSegmentID: -1, parentFlushed: false, pendingTasks: 0, forceClientRender: false, completedSegments: [], byteSize: 0, fallbackAbortableTasks: g, errorDigest: null }, k = U(a, f.chunks.length, h, f.formatContext, false, false);
              f.children.push(k);
              f.lastPushedText = false;
              var m = U(a, 0, null, f.formatContext, false, false);
              m.parentFlushed = true;
              b.blockedBoundary = h;
              b.blockedSegment = m;
              try {
                if (Hb(
                  a,
                  b,
                  d
                ), a.responseState.generateStaticMarkup || m.lastPushedText && m.textEmbedded && m.chunks.push("<!-- -->"), m.status = 1, Y(h, m), 0 === h.pendingTasks) break a;
              } catch (n) {
                m.status = 4, h.forceClientRender = true, h.errorDigest = V(a, n);
              } finally {
                b.blockedBoundary = c, b.blockedSegment = f;
              }
              b = Bb(a, e, c, k, g, b.legacyContext, b.context, b.treeContext);
              a.pingedTasks.push(b);
            }
            return;
        }
        if ("object" === typeof c && null !== c) switch (c.$$typeof) {
          case Na:
            d = Db(a, b, c.render, d, f);
            if (0 !== N) {
              c = b.treeContext;
              b.treeContext = gb(c, 1, 0);
              try {
                X(a, b, d);
              } finally {
                b.treeContext = c;
              }
            } else X(a, b, d);
            return;
          case Qa:
            c = c.type;
            d = Fb(c, d);
            Gb(a, b, c, d, f);
            return;
          case La:
            f = d.children;
            c = c._context;
            d = d.value;
            e = c._currentValue2;
            c._currentValue2 = d;
            g = E;
            E = d = { parent: g, depth: null === g ? 0 : g.depth + 1, context: c, parentValue: e, value: d };
            b.context = d;
            X(a, b, f);
            a = E;
            if (null === a) throw Error(l(403));
            d = a.parentValue;
            a.context._currentValue2 = d === Va ? a.context._defaultValue : d;
            a = E = a.parent;
            b.context = a;
            return;
          case Ma:
            d = d.children;
            d = d(c._currentValue2);
            X(a, b, d);
            return;
          case Ra:
            f = c._init;
            c = f(c._payload);
            d = Fb(c, d);
            Gb(
              a,
              b,
              c,
              d,
              void 0
            );
            return;
        }
        throw Error(l(130, null == c ? c : typeof c, ""));
      }
    }
    function X(a, b, c) {
      b.node = c;
      if ("object" === typeof c && null !== c) {
        switch (c.$$typeof) {
          case Ga:
            Gb(a, b, c.type, c.props, c.ref);
            return;
          case Ha:
            throw Error(l(257));
          case Ra:
            var d = c._init;
            c = d(c._payload);
            X(a, b, c);
            return;
        }
        if (qa(c)) {
          Ib(a, b, c);
          return;
        }
        null === c || "object" !== typeof c ? d = null : (d = Wa && c[Wa] || c["@@iterator"], d = "function" === typeof d ? d : null);
        if (d && (d = d.call(c))) {
          c = d.next();
          if (!c.done) {
            var f = [];
            do
              f.push(c.value), c = d.next();
            while (!c.done);
            Ib(a, b, f);
          }
          return;
        }
        a = Object.prototype.toString.call(c);
        throw Error(l(31, "[object Object]" === a ? "object with keys {" + Object.keys(c).join(", ") + "}" : a));
      }
      "string" === typeof c ? (d = b.blockedSegment, d.lastPushedText = Fa(b.blockedSegment.chunks, c, a.responseState, d.lastPushedText)) : "number" === typeof c && (d = b.blockedSegment, d.lastPushedText = Fa(b.blockedSegment.chunks, "" + c, a.responseState, d.lastPushedText));
    }
    function Ib(a, b, c) {
      for (var d = c.length, f = 0; f < d; f++) {
        var e = b.treeContext;
        b.treeContext = gb(e, d, f);
        try {
          Hb(a, b, c[f]);
        } finally {
          b.treeContext = e;
        }
      }
    }
    function Hb(a, b, c) {
      var d = b.blockedSegment.formatContext, f = b.legacyContext, e = b.context;
      try {
        return X(a, b, c);
      } catch (k) {
        if (rb(), "object" === typeof k && null !== k && "function" === typeof k.then) {
          c = k;
          var g = b.blockedSegment, h = U(a, g.chunks.length, null, g.formatContext, g.lastPushedText, true);
          g.children.push(h);
          g.lastPushedText = false;
          a = Bb(a, b.node, b.blockedBoundary, h, b.abortSet, b.legacyContext, b.context, b.treeContext).ping;
          c.then(a, a);
          b.blockedSegment.formatContext = d;
          b.legacyContext = f;
          b.context = e;
          G(e);
        } else throw b.blockedSegment.formatContext = d, b.legacyContext = f, b.context = e, G(e), k;
      }
    }
    function Jb(a) {
      var b = a.blockedBoundary;
      a = a.blockedSegment;
      a.status = 3;
      Kb(this, b, a);
    }
    function Lb(a, b, c) {
      var d = a.blockedBoundary;
      a.blockedSegment.status = 3;
      null === d ? (b.allPendingTasks--, 2 !== b.status && (b.status = 2, null !== b.destination && b.destination.push(null))) : (d.pendingTasks--, d.forceClientRender || (d.forceClientRender = true, a = void 0 === c ? Error(l(432)) : c, d.errorDigest = b.onError(a), d.parentFlushed && b.clientRenderedBoundaries.push(d)), d.fallbackAbortableTasks.forEach(function(a2) {
        return Lb(a2, b, c);
      }), d.fallbackAbortableTasks.clear(), b.allPendingTasks--, 0 === b.allPendingTasks && (d = b.onAllReady, d()));
    }
    function Y(a, b) {
      if (0 === b.chunks.length && 1 === b.children.length && null === b.children[0].boundary) {
        var c = b.children[0];
        c.id = b.id;
        c.parentFlushed = true;
        1 === c.status && Y(a, c);
      } else a.completedSegments.push(b);
    }
    function Kb(a, b, c) {
      if (null === b) {
        if (c.parentFlushed) {
          if (null !== a.completedRootSegment) throw Error(l(389));
          a.completedRootSegment = c;
        }
        a.pendingRootTasks--;
        0 === a.pendingRootTasks && (a.onShellError = T, b = a.onShellReady, b());
      } else b.pendingTasks--, b.forceClientRender || (0 === b.pendingTasks ? (c.parentFlushed && 1 === c.status && Y(b, c), b.parentFlushed && a.completedBoundaries.push(b), b.fallbackAbortableTasks.forEach(Jb, a), b.fallbackAbortableTasks.clear()) : c.parentFlushed && 1 === c.status && (Y(b, c), 1 === b.completedSegments.length && b.parentFlushed && a.partialBoundaries.push(b)));
      a.allPendingTasks--;
      0 === a.allPendingTasks && (a = a.onAllReady, a());
    }
    function Cb(a) {
      if (2 !== a.status) {
        var b = E, c = yb.current;
        yb.current = xb;
        var d = S;
        S = a.responseState;
        try {
          var f = a.pingedTasks, e;
          for (e = 0; e < f.length; e++) {
            var g = f[e];
            var h = a, k = g.blockedSegment;
            if (0 === k.status) {
              G(g.context);
              try {
                X(h, g, g.node), h.responseState.generateStaticMarkup || k.lastPushedText && k.textEmbedded && k.chunks.push("<!-- -->"), g.abortSet.delete(g), k.status = 1, Kb(h, g.blockedBoundary, k);
              } catch (z) {
                if (rb(), "object" === typeof z && null !== z && "function" === typeof z.then) {
                  var m = g.ping;
                  z.then(m, m);
                } else {
                  g.abortSet.delete(g);
                  k.status = 4;
                  var n = g.blockedBoundary, q = z, C = V(h, q);
                  null === n ? W(h, q) : (n.pendingTasks--, n.forceClientRender || (n.forceClientRender = true, n.errorDigest = C, n.parentFlushed && h.clientRenderedBoundaries.push(n)));
                  h.allPendingTasks--;
                  if (0 === h.allPendingTasks) {
                    var D = h.onAllReady;
                    D();
                  }
                }
              } finally {
              }
            }
          }
          f.splice(0, e);
          null !== a.destination && Mb(a, a.destination);
        } catch (z) {
          V(a, z), W(a, z);
        } finally {
          S = d, yb.current = c, c === xb && G(b);
        }
      }
    }
    function Z(a, b, c) {
      c.parentFlushed = true;
      switch (c.status) {
        case 0:
          var d = c.id = a.nextSegmentId++;
          c.lastPushedText = false;
          c.textEmbedded = false;
          a = a.responseState;
          b.push('<template id="');
          b.push(a.placeholderPrefix);
          a = d.toString(16);
          b.push(a);
          return b.push('"></template>');
        case 1:
          c.status = 2;
          var f = true;
          d = c.chunks;
          var e = 0;
          c = c.children;
          for (var g = 0; g < c.length; g++) {
            for (f = c[g]; e < f.index; e++) b.push(d[e]);
            f = Nb(a, b, f);
          }
          for (; e < d.length - 1; e++) b.push(d[e]);
          e < d.length && (f = b.push(d[e]));
          return f;
        default:
          throw Error(l(390));
      }
    }
    function Nb(a, b, c) {
      var d = c.boundary;
      if (null === d) return Z(a, b, c);
      d.parentFlushed = true;
      if (d.forceClientRender) return a.responseState.generateStaticMarkup || (d = d.errorDigest, b.push("<!--$!-->"), b.push("<template"), d && (b.push(' data-dgst="'), d = v(d), b.push(d), b.push('"')), b.push("></template>")), Z(a, b, c), a = a.responseState.generateStaticMarkup ? true : b.push("<!--/$-->"), a;
      if (0 < d.pendingTasks) {
        d.rootSegmentID = a.nextSegmentId++;
        0 < d.completedSegments.length && a.partialBoundaries.push(d);
        var f = a.responseState;
        var e = f.nextSuspenseID++;
        f = f.boundaryPrefix + e.toString(16);
        d = d.id = f;
        za(b, a.responseState, d);
        Z(a, b, c);
        return b.push("<!--/$-->");
      }
      if (d.byteSize > a.progressiveChunkSize) return d.rootSegmentID = a.nextSegmentId++, a.completedBoundaries.push(d), za(b, a.responseState, d.id), Z(a, b, c), b.push("<!--/$-->");
      a.responseState.generateStaticMarkup || b.push("<!--$-->");
      c = d.completedSegments;
      if (1 !== c.length) throw Error(l(391));
      Nb(a, b, c[0]);
      a = a.responseState.generateStaticMarkup ? true : b.push("<!--/$-->");
      return a;
    }
    function Ob(a, b, c) {
      Aa(b, a.responseState, c.formatContext, c.id);
      Nb(a, b, c);
      return Ba(b, c.formatContext);
    }
    function Pb(a, b, c) {
      for (var d = c.completedSegments, f = 0; f < d.length; f++) Qb(a, b, c, d[f]);
      d.length = 0;
      a = a.responseState;
      d = c.id;
      c = c.rootSegmentID;
      b.push(a.startInlineScript);
      a.sentCompleteBoundaryFunction ? b.push('$RC("') : (a.sentCompleteBoundaryFunction = true, b.push('function $RC(a,b){a=document.getElementById(a);b=document.getElementById(b);b.parentNode.removeChild(b);if(a){a=a.previousSibling;var f=a.parentNode,c=a.nextSibling,e=0;do{if(c&&8===c.nodeType){var d=c.data;if("/$"===d)if(0===e)break;else e--;else"$"!==d&&"$?"!==d&&"$!"!==d||e++}d=c.nextSibling;f.removeChild(c);c=d}while(c);for(;b.firstChild;)f.insertBefore(b.firstChild,c);a.data="$";a._reactRetry&&a._reactRetry()}};$RC("'));
      if (null === d) throw Error(l(395));
      c = c.toString(16);
      b.push(d);
      b.push('","');
      b.push(a.segmentPrefix);
      b.push(c);
      return b.push('")</script>');
    }
    function Qb(a, b, c, d) {
      if (2 === d.status) return true;
      var f = d.id;
      if (-1 === f) {
        if (-1 === (d.id = c.rootSegmentID)) throw Error(l(392));
        return Ob(a, b, d);
      }
      Ob(a, b, d);
      a = a.responseState;
      b.push(a.startInlineScript);
      a.sentCompleteSegmentFunction ? b.push('$RS("') : (a.sentCompleteSegmentFunction = true, b.push('function $RS(a,b){a=document.getElementById(a);b=document.getElementById(b);for(a.parentNode.removeChild(a);a.firstChild;)b.parentNode.insertBefore(a.firstChild,b);b.parentNode.removeChild(b)};$RS("'));
      b.push(a.segmentPrefix);
      f = f.toString(16);
      b.push(f);
      b.push('","');
      b.push(a.placeholderPrefix);
      b.push(f);
      return b.push('")</script>');
    }
    function Mb(a, b) {
      try {
        var c = a.completedRootSegment;
        if (null !== c && 0 === a.pendingRootTasks) {
          Nb(a, b, c);
          a.completedRootSegment = null;
          var d = a.responseState.bootstrapChunks;
          for (c = 0; c < d.length - 1; c++) b.push(d[c]);
          c < d.length && b.push(d[c]);
        }
        var f = a.clientRenderedBoundaries, e;
        for (e = 0; e < f.length; e++) {
          var g = f[e];
          d = b;
          var h = a.responseState, k = g.id, m = g.errorDigest, n = g.errorMessage, q = g.errorComponentStack;
          d.push(h.startInlineScript);
          h.sentClientRenderFunction ? d.push('$RX("') : (h.sentClientRenderFunction = true, d.push('function $RX(b,c,d,e){var a=document.getElementById(b);a&&(b=a.previousSibling,b.data="$!",a=a.dataset,c&&(a.dgst=c),d&&(a.msg=d),e&&(a.stck=e),b._reactRetry&&b._reactRetry())};$RX("'));
          if (null === k) throw Error(l(395));
          d.push(k);
          d.push('"');
          if (m || n || q) {
            d.push(",");
            var C = Da(m || "");
            d.push(C);
          }
          if (n || q) {
            d.push(",");
            var D = Da(n || "");
            d.push(D);
          }
          if (q) {
            d.push(",");
            var z = Da(q);
            d.push(z);
          }
          if (!d.push(")</script>")) {
            a.destination = null;
            e++;
            f.splice(0, e);
            return;
          }
        }
        f.splice(0, e);
        var ba = a.completedBoundaries;
        for (e = 0; e < ba.length; e++) if (!Pb(a, b, ba[e])) {
          a.destination = null;
          e++;
          ba.splice(0, e);
          return;
        }
        ba.splice(0, e);
        var ca = a.partialBoundaries;
        for (e = 0; e < ca.length; e++) {
          var mb = ca[e];
          a: {
            f = a;
            g = b;
            var da = mb.completedSegments;
            for (h = 0; h < da.length; h++) if (!Qb(f, g, mb, da[h])) {
              h++;
              da.splice(0, h);
              var nb = false;
              break a;
            }
            da.splice(0, h);
            nb = true;
          }
          if (!nb) {
            a.destination = null;
            e++;
            ca.splice(0, e);
            return;
          }
        }
        ca.splice(0, e);
        var ea = a.completedBoundaries;
        for (e = 0; e < ea.length; e++) if (!Pb(a, b, ea[e])) {
          a.destination = null;
          e++;
          ea.splice(0, e);
          return;
        }
        ea.splice(0, e);
      } finally {
        0 === a.allPendingTasks && 0 === a.pingedTasks.length && 0 === a.clientRenderedBoundaries.length && 0 === a.completedBoundaries.length && b.push(null);
      }
    }
    function Rb(a, b) {
      try {
        var c = a.abortableTasks;
        c.forEach(function(c2) {
          return Lb(c2, a, b);
        });
        c.clear();
        null !== a.destination && Mb(a, a.destination);
      } catch (d) {
        V(a, d), W(a, d);
      }
    }
    function Sb() {
    }
    function Tb(a, b, c, d) {
      var f = false, e = null, g = "", h = { push: function(a2) {
        null !== a2 && (g += a2);
        return true;
      }, destroy: function(a2) {
        f = true;
        e = a2;
      } }, k = false;
      a = Ab(a, Ea(c, b ? b.identifierPrefix : void 0), { insertionMode: 1, selectedValue: null }, Infinity, Sb, void 0, function() {
        k = true;
      }, void 0, void 0);
      Cb(a);
      Rb(a, d);
      if (1 === a.status) a.status = 2, h.destroy(a.fatalError);
      else if (2 !== a.status && null === a.destination) {
        a.destination = h;
        try {
          Mb(a, h);
        } catch (m) {
          V(a, m), W(a, m);
        }
      }
      if (f) throw e;
      if (!k) throw Error(l(426));
      return g;
    }
    exports.renderToNodeStream = function() {
      throw Error(l(207));
    };
    exports.renderToStaticMarkup = function(a, b) {
      return Tb(a, b, true, 'The server used "renderToStaticMarkup" which does not support Suspense. If you intended to have the server wait for the suspended component please switch to "renderToReadableStream" which supports Suspense on the server');
    };
    exports.renderToStaticNodeStream = function() {
      throw Error(l(208));
    };
    exports.renderToString = function(a, b) {
      return Tb(a, b, false, 'The server used "renderToString" which does not support Suspense. If you intended for this Suspense boundary to render the fallback content on the server consider throwing an Error somewhere within the Suspense boundary. If you intended to have the server wait for the suspended component please switch to "renderToReadableStream" which supports Suspense on the server');
    };
    exports.version = "18.3.1";
  }
});

// node_modules/react-dom/cjs/react-dom-server.browser.production.min.js
var require_react_dom_server_browser_production_min = __commonJS({
  "node_modules/react-dom/cjs/react-dom-server.browser.production.min.js"(exports) {
    "use strict";
    var aa = require_react();
    function k(a) {
      for (var b = "https://reactjs.org/docs/error-decoder.html?invariant=" + a, c = 1; c < arguments.length; c++) b += "&args[]=" + encodeURIComponent(arguments[c]);
      return "Minified React error #" + a + "; visit " + b + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
    }
    var l = null;
    var n = 0;
    function p(a, b) {
      if (0 !== b.length) if (512 < b.length) 0 < n && (a.enqueue(new Uint8Array(l.buffer, 0, n)), l = new Uint8Array(512), n = 0), a.enqueue(b);
      else {
        var c = l.length - n;
        c < b.length && (0 === c ? a.enqueue(l) : (l.set(b.subarray(0, c), n), a.enqueue(l), b = b.subarray(c)), l = new Uint8Array(512), n = 0);
        l.set(b, n);
        n += b.length;
      }
    }
    function t(a, b) {
      p(a, b);
      return true;
    }
    function ba(a) {
      l && 0 < n && (a.enqueue(new Uint8Array(l.buffer, 0, n)), l = null, n = 0);
    }
    var ca = new TextEncoder();
    function u(a) {
      return ca.encode(a);
    }
    function w(a) {
      return ca.encode(a);
    }
    function da(a, b) {
      "function" === typeof a.error ? a.error(b) : a.close();
    }
    var x = Object.prototype.hasOwnProperty;
    var ea = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/;
    var fa = {};
    var ha = {};
    function ia(a) {
      if (x.call(ha, a)) return true;
      if (x.call(fa, a)) return false;
      if (ea.test(a)) return ha[a] = true;
      fa[a] = true;
      return false;
    }
    function y(a, b, c, d, f, e, g) {
      this.acceptsBooleans = 2 === b || 3 === b || 4 === b;
      this.attributeName = d;
      this.attributeNamespace = f;
      this.mustUseProperty = c;
      this.propertyName = a;
      this.type = b;
      this.sanitizeURL = e;
      this.removeEmptyString = g;
    }
    var z = {};
    "children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(a) {
      z[a] = new y(a, 0, false, a, null, false, false);
    });
    [["acceptCharset", "accept-charset"], ["className", "class"], ["htmlFor", "for"], ["httpEquiv", "http-equiv"]].forEach(function(a) {
      var b = a[0];
      z[b] = new y(b, 1, false, a[1], null, false, false);
    });
    ["contentEditable", "draggable", "spellCheck", "value"].forEach(function(a) {
      z[a] = new y(a, 2, false, a.toLowerCase(), null, false, false);
    });
    ["autoReverse", "externalResourcesRequired", "focusable", "preserveAlpha"].forEach(function(a) {
      z[a] = new y(a, 2, false, a, null, false, false);
    });
    "allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(a) {
      z[a] = new y(a, 3, false, a.toLowerCase(), null, false, false);
    });
    ["checked", "multiple", "muted", "selected"].forEach(function(a) {
      z[a] = new y(a, 3, true, a, null, false, false);
    });
    ["capture", "download"].forEach(function(a) {
      z[a] = new y(a, 4, false, a, null, false, false);
    });
    ["cols", "rows", "size", "span"].forEach(function(a) {
      z[a] = new y(a, 6, false, a, null, false, false);
    });
    ["rowSpan", "start"].forEach(function(a) {
      z[a] = new y(a, 5, false, a.toLowerCase(), null, false, false);
    });
    var ja = /[\-:]([a-z])/g;
    function ka(a) {
      return a[1].toUpperCase();
    }
    "accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(a) {
      var b = a.replace(
        ja,
        ka
      );
      z[b] = new y(b, 1, false, a, null, false, false);
    });
    "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(a) {
      var b = a.replace(ja, ka);
      z[b] = new y(b, 1, false, a, "http://www.w3.org/1999/xlink", false, false);
    });
    ["xml:base", "xml:lang", "xml:space"].forEach(function(a) {
      var b = a.replace(ja, ka);
      z[b] = new y(b, 1, false, a, "http://www.w3.org/XML/1998/namespace", false, false);
    });
    ["tabIndex", "crossOrigin"].forEach(function(a) {
      z[a] = new y(a, 1, false, a.toLowerCase(), null, false, false);
    });
    z.xlinkHref = new y("xlinkHref", 1, false, "xlink:href", "http://www.w3.org/1999/xlink", true, false);
    ["src", "href", "action", "formAction"].forEach(function(a) {
      z[a] = new y(a, 1, false, a.toLowerCase(), null, true, true);
    });
    var B = {
      animationIterationCount: true,
      aspectRatio: true,
      borderImageOutset: true,
      borderImageSlice: true,
      borderImageWidth: true,
      boxFlex: true,
      boxFlexGroup: true,
      boxOrdinalGroup: true,
      columnCount: true,
      columns: true,
      flex: true,
      flexGrow: true,
      flexPositive: true,
      flexShrink: true,
      flexNegative: true,
      flexOrder: true,
      gridArea: true,
      gridRow: true,
      gridRowEnd: true,
      gridRowSpan: true,
      gridRowStart: true,
      gridColumn: true,
      gridColumnEnd: true,
      gridColumnSpan: true,
      gridColumnStart: true,
      fontWeight: true,
      lineClamp: true,
      lineHeight: true,
      opacity: true,
      order: true,
      orphans: true,
      tabSize: true,
      widows: true,
      zIndex: true,
      zoom: true,
      fillOpacity: true,
      floodOpacity: true,
      stopOpacity: true,
      strokeDasharray: true,
      strokeDashoffset: true,
      strokeMiterlimit: true,
      strokeOpacity: true,
      strokeWidth: true
    };
    var la = ["Webkit", "ms", "Moz", "O"];
    Object.keys(B).forEach(function(a) {
      la.forEach(function(b) {
        b = b + a.charAt(0).toUpperCase() + a.substring(1);
        B[b] = B[a];
      });
    });
    var oa = /["'&<>]/;
    function C(a) {
      if ("boolean" === typeof a || "number" === typeof a) return "" + a;
      a = "" + a;
      var b = oa.exec(a);
      if (b) {
        var c = "", d, f = 0;
        for (d = b.index; d < a.length; d++) {
          switch (a.charCodeAt(d)) {
            case 34:
              b = "&quot;";
              break;
            case 38:
              b = "&amp;";
              break;
            case 39:
              b = "&#x27;";
              break;
            case 60:
              b = "&lt;";
              break;
            case 62:
              b = "&gt;";
              break;
            default:
              continue;
          }
          f !== d && (c += a.substring(f, d));
          f = d + 1;
          c += b;
        }
        a = f !== d ? c + a.substring(f, d) : c;
      }
      return a;
    }
    var pa = /([A-Z])/g;
    var qa = /^ms-/;
    var ra = Array.isArray;
    var sa = w("<script>");
    var ta = w("</script>");
    var ua = w('<script src="');
    var va = w('<script type="module" src="');
    var wa = w('" async=""></script>');
    var xa = /(<\/|<)(s)(cript)/gi;
    function ya(a, b, c, d) {
      return "" + b + ("s" === c ? "\\u0073" : "\\u0053") + d;
    }
    function za(a, b, c, d, f) {
      a = void 0 === a ? "" : a;
      b = void 0 === b ? sa : w('<script nonce="' + C(b) + '">');
      var e = [];
      void 0 !== c && e.push(b, u(("" + c).replace(xa, ya)), ta);
      if (void 0 !== d) for (c = 0; c < d.length; c++) e.push(ua, u(C(d[c])), wa);
      if (void 0 !== f) for (d = 0; d < f.length; d++) e.push(va, u(C(f[d])), wa);
      return { bootstrapChunks: e, startInlineScript: b, placeholderPrefix: w(a + "P:"), segmentPrefix: w(a + "S:"), boundaryPrefix: a + "B:", idPrefix: a, nextSuspenseID: 0, sentCompleteSegmentFunction: false, sentCompleteBoundaryFunction: false, sentClientRenderFunction: false };
    }
    function D(a, b) {
      return { insertionMode: a, selectedValue: b };
    }
    function Aa(a) {
      return D("http://www.w3.org/2000/svg" === a ? 2 : "http://www.w3.org/1998/Math/MathML" === a ? 3 : 0, null);
    }
    function Ba(a, b, c) {
      switch (b) {
        case "select":
          return D(1, null != c.value ? c.value : c.defaultValue);
        case "svg":
          return D(2, null);
        case "math":
          return D(3, null);
        case "foreignObject":
          return D(1, null);
        case "table":
          return D(4, null);
        case "thead":
        case "tbody":
        case "tfoot":
          return D(5, null);
        case "colgroup":
          return D(7, null);
        case "tr":
          return D(6, null);
      }
      return 4 <= a.insertionMode || 0 === a.insertionMode ? D(1, null) : a;
    }
    var Ca = w("<!-- -->");
    function Da(a, b, c, d) {
      if ("" === b) return d;
      d && a.push(Ca);
      a.push(u(C(b)));
      return true;
    }
    var Ea = /* @__PURE__ */ new Map();
    var Fa = w(' style="');
    var Ga = w(":");
    var Ha = w(";");
    function Ia(a, b, c) {
      if ("object" !== typeof c) throw Error(k(62));
      b = true;
      for (var d in c) if (x.call(c, d)) {
        var f = c[d];
        if (null != f && "boolean" !== typeof f && "" !== f) {
          if (0 === d.indexOf("--")) {
            var e = u(C(d));
            f = u(C(("" + f).trim()));
          } else {
            e = d;
            var g = Ea.get(e);
            void 0 !== g ? e = g : (g = w(C(e.replace(pa, "-$1").toLowerCase().replace(qa, "-ms-"))), Ea.set(e, g), e = g);
            f = "number" === typeof f ? 0 === f || x.call(B, d) ? u("" + f) : u(f + "px") : u(C(("" + f).trim()));
          }
          b ? (b = false, a.push(Fa, e, Ga, f)) : a.push(Ha, e, Ga, f);
        }
      }
      b || a.push(E);
    }
    var H = w(" ");
    var I = w('="');
    var E = w('"');
    var Ja = w('=""');
    function J(a, b, c, d) {
      switch (c) {
        case "style":
          Ia(a, b, d);
          return;
        case "defaultValue":
        case "defaultChecked":
        case "innerHTML":
        case "suppressContentEditableWarning":
        case "suppressHydrationWarning":
          return;
      }
      if (!(2 < c.length) || "o" !== c[0] && "O" !== c[0] || "n" !== c[1] && "N" !== c[1]) {
        if (b = z.hasOwnProperty(c) ? z[c] : null, null !== b) {
          switch (typeof d) {
            case "function":
            case "symbol":
              return;
            case "boolean":
              if (!b.acceptsBooleans) return;
          }
          c = u(b.attributeName);
          switch (b.type) {
            case 3:
              d && a.push(H, c, Ja);
              break;
            case 4:
              true === d ? a.push(H, c, Ja) : false !== d && a.push(H, c, I, u(C(d)), E);
              break;
            case 5:
              isNaN(d) || a.push(H, c, I, u(C(d)), E);
              break;
            case 6:
              !isNaN(d) && 1 <= d && a.push(H, c, I, u(C(d)), E);
              break;
            default:
              b.sanitizeURL && (d = "" + d), a.push(H, c, I, u(C(d)), E);
          }
        } else if (ia(c)) {
          switch (typeof d) {
            case "function":
            case "symbol":
              return;
            case "boolean":
              if (b = c.toLowerCase().slice(0, 5), "data-" !== b && "aria-" !== b) return;
          }
          a.push(H, u(c), I, u(C(d)), E);
        }
      }
    }
    var K = w(">");
    var Ka = w("/>");
    function L(a, b, c) {
      if (null != b) {
        if (null != c) throw Error(k(60));
        if ("object" !== typeof b || !("__html" in b)) throw Error(k(61));
        b = b.__html;
        null !== b && void 0 !== b && a.push(u("" + b));
      }
    }
    function La(a) {
      var b = "";
      aa.Children.forEach(a, function(a2) {
        null != a2 && (b += a2);
      });
      return b;
    }
    var Ma = w(' selected=""');
    function Na(a, b, c, d) {
      a.push(M(c));
      var f = c = null, e;
      for (e in b) if (x.call(b, e)) {
        var g = b[e];
        if (null != g) switch (e) {
          case "children":
            c = g;
            break;
          case "dangerouslySetInnerHTML":
            f = g;
            break;
          default:
            J(a, d, e, g);
        }
      }
      a.push(K);
      L(a, f, c);
      return "string" === typeof c ? (a.push(u(C(c))), null) : c;
    }
    var Oa = w("\n");
    var Pa = /^[a-zA-Z][a-zA-Z:_\.\-\d]*$/;
    var Qa = /* @__PURE__ */ new Map();
    function M(a) {
      var b = Qa.get(a);
      if (void 0 === b) {
        if (!Pa.test(a)) throw Error(k(65, a));
        b = w("<" + a);
        Qa.set(a, b);
      }
      return b;
    }
    var Ra = w("<!DOCTYPE html>");
    function Sa(a, b, c, d, f) {
      switch (b) {
        case "select":
          a.push(M("select"));
          var e = null, g = null;
          for (r2 in c) if (x.call(c, r2)) {
            var h = c[r2];
            if (null != h) switch (r2) {
              case "children":
                e = h;
                break;
              case "dangerouslySetInnerHTML":
                g = h;
                break;
              case "defaultValue":
              case "value":
                break;
              default:
                J(a, d, r2, h);
            }
          }
          a.push(K);
          L(a, g, e);
          return e;
        case "option":
          g = f.selectedValue;
          a.push(M("option"));
          var m = h = null, q = null;
          var r2 = null;
          for (e in c) if (x.call(c, e)) {
            var v = c[e];
            if (null != v) switch (e) {
              case "children":
                h = v;
                break;
              case "selected":
                q = v;
                break;
              case "dangerouslySetInnerHTML":
                r2 = v;
                break;
              case "value":
                m = v;
              default:
                J(a, d, e, v);
            }
          }
          if (null != g) if (c = null !== m ? "" + m : La(h), ra(g)) for (d = 0; d < g.length; d++) {
            if ("" + g[d] === c) {
              a.push(Ma);
              break;
            }
          }
          else "" + g === c && a.push(Ma);
          else q && a.push(Ma);
          a.push(K);
          L(a, r2, h);
          return h;
        case "textarea":
          a.push(M("textarea"));
          r2 = g = e = null;
          for (h in c) if (x.call(c, h) && (m = c[h], null != m)) switch (h) {
            case "children":
              r2 = m;
              break;
            case "value":
              e = m;
              break;
            case "defaultValue":
              g = m;
              break;
            case "dangerouslySetInnerHTML":
              throw Error(k(91));
            default:
              J(a, d, h, m);
          }
          null === e && null !== g && (e = g);
          a.push(K);
          if (null != r2) {
            if (null != e) throw Error(k(92));
            if (ra(r2) && 1 < r2.length) throw Error(k(93));
            e = "" + r2;
          }
          "string" === typeof e && "\n" === e[0] && a.push(Oa);
          null !== e && a.push(u(C("" + e)));
          return null;
        case "input":
          a.push(M("input"));
          m = r2 = h = e = null;
          for (g in c) if (x.call(c, g) && (q = c[g], null != q)) switch (g) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error(k(399, "input"));
            case "defaultChecked":
              m = q;
              break;
            case "defaultValue":
              h = q;
              break;
            case "checked":
              r2 = q;
              break;
            case "value":
              e = q;
              break;
            default:
              J(a, d, g, q);
          }
          null !== r2 ? J(
            a,
            d,
            "checked",
            r2
          ) : null !== m && J(a, d, "checked", m);
          null !== e ? J(a, d, "value", e) : null !== h && J(a, d, "value", h);
          a.push(Ka);
          return null;
        case "menuitem":
          a.push(M("menuitem"));
          for (var A in c) if (x.call(c, A) && (e = c[A], null != e)) switch (A) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error(k(400));
            default:
              J(a, d, A, e);
          }
          a.push(K);
          return null;
        case "title":
          a.push(M("title"));
          e = null;
          for (v in c) if (x.call(c, v) && (g = c[v], null != g)) switch (v) {
            case "children":
              e = g;
              break;
            case "dangerouslySetInnerHTML":
              throw Error(k(434));
            default:
              J(a, d, v, g);
          }
          a.push(K);
          return e;
        case "listing":
        case "pre":
          a.push(M(b));
          g = e = null;
          for (m in c) if (x.call(c, m) && (h = c[m], null != h)) switch (m) {
            case "children":
              e = h;
              break;
            case "dangerouslySetInnerHTML":
              g = h;
              break;
            default:
              J(a, d, m, h);
          }
          a.push(K);
          if (null != g) {
            if (null != e) throw Error(k(60));
            if ("object" !== typeof g || !("__html" in g)) throw Error(k(61));
            c = g.__html;
            null !== c && void 0 !== c && ("string" === typeof c && 0 < c.length && "\n" === c[0] ? a.push(Oa, u(c)) : a.push(u("" + c)));
          }
          "string" === typeof e && "\n" === e[0] && a.push(Oa);
          return e;
        case "area":
        case "base":
        case "br":
        case "col":
        case "embed":
        case "hr":
        case "img":
        case "keygen":
        case "link":
        case "meta":
        case "param":
        case "source":
        case "track":
        case "wbr":
          a.push(M(b));
          for (var F in c) if (x.call(c, F) && (e = c[F], null != e)) switch (F) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error(k(399, b));
            default:
              J(a, d, F, e);
          }
          a.push(Ka);
          return null;
        case "annotation-xml":
        case "color-profile":
        case "font-face":
        case "font-face-src":
        case "font-face-uri":
        case "font-face-format":
        case "font-face-name":
        case "missing-glyph":
          return Na(a, c, b, d);
        case "html":
          return 0 === f.insertionMode && a.push(Ra), Na(a, c, b, d);
        default:
          if (-1 === b.indexOf("-") && "string" !== typeof c.is) return Na(a, c, b, d);
          a.push(M(b));
          g = e = null;
          for (q in c) if (x.call(c, q) && (h = c[q], null != h)) switch (q) {
            case "children":
              e = h;
              break;
            case "dangerouslySetInnerHTML":
              g = h;
              break;
            case "style":
              Ia(a, d, h);
              break;
            case "suppressContentEditableWarning":
            case "suppressHydrationWarning":
              break;
            default:
              ia(q) && "function" !== typeof h && "symbol" !== typeof h && a.push(H, u(q), I, u(C(h)), E);
          }
          a.push(K);
          L(a, g, e);
          return e;
      }
    }
    var Ta = w("</");
    var Ua = w(">");
    var Va = w('<template id="');
    var Wa = w('"></template>');
    var Xa = w("<!--$-->");
    var Ya = w('<!--$?--><template id="');
    var Za = w('"></template>');
    var $a = w("<!--$!-->");
    var ab = w("<!--/$-->");
    var bb = w("<template");
    var cb = w('"');
    var db = w(' data-dgst="');
    w(' data-msg="');
    w(' data-stck="');
    var eb = w("></template>");
    function fb(a, b, c) {
      p(a, Ya);
      if (null === c) throw Error(k(395));
      p(a, c);
      return t(a, Za);
    }
    var gb = w('<div hidden id="');
    var hb = w('">');
    var ib = w("</div>");
    var jb = w('<svg aria-hidden="true" style="display:none" id="');
    var kb = w('">');
    var lb = w("</svg>");
    var mb = w('<math aria-hidden="true" style="display:none" id="');
    var nb = w('">');
    var ob = w("</math>");
    var pb = w('<table hidden id="');
    var qb = w('">');
    var rb = w("</table>");
    var sb = w('<table hidden><tbody id="');
    var tb = w('">');
    var ub = w("</tbody></table>");
    var vb = w('<table hidden><tr id="');
    var wb = w('">');
    var xb = w("</tr></table>");
    var yb = w('<table hidden><colgroup id="');
    var zb = w('">');
    var Ab = w("</colgroup></table>");
    function Bb(a, b, c, d) {
      switch (c.insertionMode) {
        case 0:
        case 1:
          return p(a, gb), p(a, b.segmentPrefix), p(a, u(d.toString(16))), t(a, hb);
        case 2:
          return p(a, jb), p(a, b.segmentPrefix), p(a, u(d.toString(16))), t(a, kb);
        case 3:
          return p(a, mb), p(a, b.segmentPrefix), p(a, u(d.toString(16))), t(a, nb);
        case 4:
          return p(a, pb), p(a, b.segmentPrefix), p(a, u(d.toString(16))), t(a, qb);
        case 5:
          return p(a, sb), p(a, b.segmentPrefix), p(a, u(d.toString(16))), t(a, tb);
        case 6:
          return p(a, vb), p(a, b.segmentPrefix), p(a, u(d.toString(16))), t(a, wb);
        case 7:
          return p(
            a,
            yb
          ), p(a, b.segmentPrefix), p(a, u(d.toString(16))), t(a, zb);
        default:
          throw Error(k(397));
      }
    }
    function Cb(a, b) {
      switch (b.insertionMode) {
        case 0:
        case 1:
          return t(a, ib);
        case 2:
          return t(a, lb);
        case 3:
          return t(a, ob);
        case 4:
          return t(a, rb);
        case 5:
          return t(a, ub);
        case 6:
          return t(a, xb);
        case 7:
          return t(a, Ab);
        default:
          throw Error(k(397));
      }
    }
    var Db = w('function $RS(a,b){a=document.getElementById(a);b=document.getElementById(b);for(a.parentNode.removeChild(a);a.firstChild;)b.parentNode.insertBefore(a.firstChild,b);b.parentNode.removeChild(b)};$RS("');
    var Eb = w('$RS("');
    var Gb = w('","');
    var Hb = w('")</script>');
    var Ib = w('function $RC(a,b){a=document.getElementById(a);b=document.getElementById(b);b.parentNode.removeChild(b);if(a){a=a.previousSibling;var f=a.parentNode,c=a.nextSibling,e=0;do{if(c&&8===c.nodeType){var d=c.data;if("/$"===d)if(0===e)break;else e--;else"$"!==d&&"$?"!==d&&"$!"!==d||e++}d=c.nextSibling;f.removeChild(c);c=d}while(c);for(;b.firstChild;)f.insertBefore(b.firstChild,c);a.data="$";a._reactRetry&&a._reactRetry()}};$RC("');
    var Jb = w('$RC("');
    var Kb = w('","');
    var Lb = w('")</script>');
    var Mb = w('function $RX(b,c,d,e){var a=document.getElementById(b);a&&(b=a.previousSibling,b.data="$!",a=a.dataset,c&&(a.dgst=c),d&&(a.msg=d),e&&(a.stck=e),b._reactRetry&&b._reactRetry())};$RX("');
    var Nb = w('$RX("');
    var Ob = w('"');
    var Pb = w(")</script>");
    var Qb = w(",");
    var Rb = /[<\u2028\u2029]/g;
    function Sb(a) {
      return JSON.stringify(a).replace(Rb, function(a2) {
        switch (a2) {
          case "<":
            return "\\u003c";
          case "\u2028":
            return "\\u2028";
          case "\u2029":
            return "\\u2029";
          default:
            throw Error("escapeJSStringsForInstructionScripts encountered a match it does not know how to replace. this means the match regex and the replacement characters are no longer in sync. This is a bug in React");
        }
      });
    }
    var N = Object.assign;
    var Tb = Symbol.for("react.element");
    var Ub = Symbol.for("react.portal");
    var Vb = Symbol.for("react.fragment");
    var Wb = Symbol.for("react.strict_mode");
    var Xb = Symbol.for("react.profiler");
    var Yb = Symbol.for("react.provider");
    var Zb = Symbol.for("react.context");
    var $b = Symbol.for("react.forward_ref");
    var ac = Symbol.for("react.suspense");
    var bc = Symbol.for("react.suspense_list");
    var cc = Symbol.for("react.memo");
    var dc = Symbol.for("react.lazy");
    var ec = Symbol.for("react.scope");
    var fc = Symbol.for("react.debug_trace_mode");
    var gc = Symbol.for("react.legacy_hidden");
    var hc = Symbol.for("react.default_value");
    var ic = Symbol.iterator;
    function jc(a) {
      if (null == a) return null;
      if ("function" === typeof a) return a.displayName || a.name || null;
      if ("string" === typeof a) return a;
      switch (a) {
        case Vb:
          return "Fragment";
        case Ub:
          return "Portal";
        case Xb:
          return "Profiler";
        case Wb:
          return "StrictMode";
        case ac:
          return "Suspense";
        case bc:
          return "SuspenseList";
      }
      if ("object" === typeof a) switch (a.$$typeof) {
        case Zb:
          return (a.displayName || "Context") + ".Consumer";
        case Yb:
          return (a._context.displayName || "Context") + ".Provider";
        case $b:
          var b = a.render;
          a = a.displayName;
          a || (a = b.displayName || b.name || "", a = "" !== a ? "ForwardRef(" + a + ")" : "ForwardRef");
          return a;
        case cc:
          return b = a.displayName || null, null !== b ? b : jc(a.type) || "Memo";
        case dc:
          b = a._payload;
          a = a._init;
          try {
            return jc(a(b));
          } catch (c) {
          }
      }
      return null;
    }
    var kc = {};
    function lc(a, b) {
      a = a.contextTypes;
      if (!a) return kc;
      var c = {}, d;
      for (d in a) c[d] = b[d];
      return c;
    }
    var O = null;
    function P(a, b) {
      if (a !== b) {
        a.context._currentValue = a.parentValue;
        a = a.parent;
        var c = b.parent;
        if (null === a) {
          if (null !== c) throw Error(k(401));
        } else {
          if (null === c) throw Error(k(401));
          P(a, c);
        }
        b.context._currentValue = b.value;
      }
    }
    function mc(a) {
      a.context._currentValue = a.parentValue;
      a = a.parent;
      null !== a && mc(a);
    }
    function nc(a) {
      var b = a.parent;
      null !== b && nc(b);
      a.context._currentValue = a.value;
    }
    function oc(a, b) {
      a.context._currentValue = a.parentValue;
      a = a.parent;
      if (null === a) throw Error(k(402));
      a.depth === b.depth ? P(a, b) : oc(a, b);
    }
    function pc(a, b) {
      var c = b.parent;
      if (null === c) throw Error(k(402));
      a.depth === c.depth ? P(a, c) : pc(a, c);
      b.context._currentValue = b.value;
    }
    function Q(a) {
      var b = O;
      b !== a && (null === b ? nc(a) : null === a ? mc(b) : b.depth === a.depth ? P(b, a) : b.depth > a.depth ? oc(b, a) : pc(b, a), O = a);
    }
    var qc = { isMounted: function() {
      return false;
    }, enqueueSetState: function(a, b) {
      a = a._reactInternals;
      null !== a.queue && a.queue.push(b);
    }, enqueueReplaceState: function(a, b) {
      a = a._reactInternals;
      a.replace = true;
      a.queue = [b];
    }, enqueueForceUpdate: function() {
    } };
    function rc(a, b, c, d) {
      var f = void 0 !== a.state ? a.state : null;
      a.updater = qc;
      a.props = c;
      a.state = f;
      var e = { queue: [], replace: false };
      a._reactInternals = e;
      var g = b.contextType;
      a.context = "object" === typeof g && null !== g ? g._currentValue : d;
      g = b.getDerivedStateFromProps;
      "function" === typeof g && (g = g(c, f), f = null === g || void 0 === g ? f : N({}, f, g), a.state = f);
      if ("function" !== typeof b.getDerivedStateFromProps && "function" !== typeof a.getSnapshotBeforeUpdate && ("function" === typeof a.UNSAFE_componentWillMount || "function" === typeof a.componentWillMount)) if (b = a.state, "function" === typeof a.componentWillMount && a.componentWillMount(), "function" === typeof a.UNSAFE_componentWillMount && a.UNSAFE_componentWillMount(), b !== a.state && qc.enqueueReplaceState(a, a.state, null), null !== e.queue && 0 < e.queue.length) if (b = e.queue, g = e.replace, e.queue = null, e.replace = false, g && 1 === b.length) a.state = b[0];
      else {
        e = g ? b[0] : a.state;
        f = true;
        for (g = g ? 1 : 0; g < b.length; g++) {
          var h = b[g];
          h = "function" === typeof h ? h.call(a, e, c, d) : h;
          null != h && (f ? (f = false, e = N({}, e, h)) : N(e, h));
        }
        a.state = e;
      }
      else e.queue = null;
    }
    var sc = { id: 1, overflow: "" };
    function tc(a, b, c) {
      var d = a.id;
      a = a.overflow;
      var f = 32 - uc(d) - 1;
      d &= ~(1 << f);
      c += 1;
      var e = 32 - uc(b) + f;
      if (30 < e) {
        var g = f - f % 5;
        e = (d & (1 << g) - 1).toString(32);
        d >>= g;
        f -= g;
        return { id: 1 << 32 - uc(b) + f | c << f | d, overflow: e + a };
      }
      return { id: 1 << e | c << f | d, overflow: a };
    }
    var uc = Math.clz32 ? Math.clz32 : vc;
    var wc = Math.log;
    var xc = Math.LN2;
    function vc(a) {
      a >>>= 0;
      return 0 === a ? 32 : 31 - (wc(a) / xc | 0) | 0;
    }
    function yc(a, b) {
      return a === b && (0 !== a || 1 / a === 1 / b) || a !== a && b !== b;
    }
    var zc = "function" === typeof Object.is ? Object.is : yc;
    var R = null;
    var Ac = null;
    var Bc = null;
    var S = null;
    var T = false;
    var Cc = false;
    var U = 0;
    var V = null;
    var Dc = 0;
    function W() {
      if (null === R) throw Error(k(321));
      return R;
    }
    function Ec() {
      if (0 < Dc) throw Error(k(312));
      return { memoizedState: null, queue: null, next: null };
    }
    function Fc() {
      null === S ? null === Bc ? (T = false, Bc = S = Ec()) : (T = true, S = Bc) : null === S.next ? (T = false, S = S.next = Ec()) : (T = true, S = S.next);
      return S;
    }
    function Gc() {
      Ac = R = null;
      Cc = false;
      Bc = null;
      Dc = 0;
      S = V = null;
    }
    function Hc(a, b) {
      return "function" === typeof b ? b(a) : b;
    }
    function Ic(a, b, c) {
      R = W();
      S = Fc();
      if (T) {
        var d = S.queue;
        b = d.dispatch;
        if (null !== V && (c = V.get(d), void 0 !== c)) {
          V.delete(d);
          d = S.memoizedState;
          do
            d = a(d, c.action), c = c.next;
          while (null !== c);
          S.memoizedState = d;
          return [d, b];
        }
        return [S.memoizedState, b];
      }
      a = a === Hc ? "function" === typeof b ? b() : b : void 0 !== c ? c(b) : b;
      S.memoizedState = a;
      a = S.queue = { last: null, dispatch: null };
      a = a.dispatch = Jc.bind(null, R, a);
      return [S.memoizedState, a];
    }
    function Kc(a, b) {
      R = W();
      S = Fc();
      b = void 0 === b ? null : b;
      if (null !== S) {
        var c = S.memoizedState;
        if (null !== c && null !== b) {
          var d = c[1];
          a: if (null === d) d = false;
          else {
            for (var f = 0; f < d.length && f < b.length; f++) if (!zc(b[f], d[f])) {
              d = false;
              break a;
            }
            d = true;
          }
          if (d) return c[0];
        }
      }
      a = a();
      S.memoizedState = [a, b];
      return a;
    }
    function Jc(a, b, c) {
      if (25 <= Dc) throw Error(k(301));
      if (a === R) if (Cc = true, a = { action: c, next: null }, null === V && (V = /* @__PURE__ */ new Map()), c = V.get(b), void 0 === c) V.set(b, a);
      else {
        for (b = c; null !== b.next; ) b = b.next;
        b.next = a;
      }
    }
    function Lc() {
      throw Error(k(394));
    }
    function Mc() {
    }
    var Oc = { readContext: function(a) {
      return a._currentValue;
    }, useContext: function(a) {
      W();
      return a._currentValue;
    }, useMemo: Kc, useReducer: Ic, useRef: function(a) {
      R = W();
      S = Fc();
      var b = S.memoizedState;
      return null === b ? (a = { current: a }, S.memoizedState = a) : b;
    }, useState: function(a) {
      return Ic(Hc, a);
    }, useInsertionEffect: Mc, useLayoutEffect: function() {
    }, useCallback: function(a, b) {
      return Kc(function() {
        return a;
      }, b);
    }, useImperativeHandle: Mc, useEffect: Mc, useDebugValue: Mc, useDeferredValue: function(a) {
      W();
      return a;
    }, useTransition: function() {
      W();
      return [false, Lc];
    }, useId: function() {
      var a = Ac.treeContext;
      var b = a.overflow;
      a = a.id;
      a = (a & ~(1 << 32 - uc(a) - 1)).toString(32) + b;
      var c = Nc;
      if (null === c) throw Error(k(404));
      b = U++;
      a = ":" + c.idPrefix + "R" + a;
      0 < b && (a += "H" + b.toString(32));
      return a + ":";
    }, useMutableSource: function(a, b) {
      W();
      return b(a._source);
    }, useSyncExternalStore: function(a, b, c) {
      if (void 0 === c) throw Error(k(407));
      return c();
    } };
    var Nc = null;
    var Pc = aa.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
    function Qc(a) {
      console.error(a);
      return null;
    }
    function X() {
    }
    function Rc(a, b, c, d, f, e, g, h, m) {
      var q = [], r2 = /* @__PURE__ */ new Set();
      b = { destination: null, responseState: b, progressiveChunkSize: void 0 === d ? 12800 : d, status: 0, fatalError: null, nextSegmentId: 0, allPendingTasks: 0, pendingRootTasks: 0, completedRootSegment: null, abortableTasks: r2, pingedTasks: q, clientRenderedBoundaries: [], completedBoundaries: [], partialBoundaries: [], onError: void 0 === f ? Qc : f, onAllReady: void 0 === e ? X : e, onShellReady: void 0 === g ? X : g, onShellError: void 0 === h ? X : h, onFatalError: void 0 === m ? X : m };
      c = Sc(b, 0, null, c, false, false);
      c.parentFlushed = true;
      a = Tc(b, a, null, c, r2, kc, null, sc);
      q.push(a);
      return b;
    }
    function Tc(a, b, c, d, f, e, g, h) {
      a.allPendingTasks++;
      null === c ? a.pendingRootTasks++ : c.pendingTasks++;
      var m = { node: b, ping: function() {
        var b2 = a.pingedTasks;
        b2.push(m);
        1 === b2.length && Uc(a);
      }, blockedBoundary: c, blockedSegment: d, abortSet: f, legacyContext: e, context: g, treeContext: h };
      f.add(m);
      return m;
    }
    function Sc(a, b, c, d, f, e) {
      return { status: 0, id: -1, index: b, parentFlushed: false, chunks: [], children: [], formatContext: d, boundary: c, lastPushedText: f, textEmbedded: e };
    }
    function Y(a, b) {
      a = a.onError(b);
      if (null != a && "string" !== typeof a) throw Error('onError returned something with a type other than "string". onError should return a string and may return null or undefined but must not return anything else. It received something of type "' + typeof a + '" instead');
      return a;
    }
    function Vc(a, b) {
      var c = a.onShellError;
      c(b);
      c = a.onFatalError;
      c(b);
      null !== a.destination ? (a.status = 2, da(a.destination, b)) : (a.status = 1, a.fatalError = b);
    }
    function Wc(a, b, c, d, f) {
      R = {};
      Ac = b;
      U = 0;
      for (a = c(d, f); Cc; ) Cc = false, U = 0, Dc += 1, S = null, a = c(d, f);
      Gc();
      return a;
    }
    function Xc(a, b, c, d) {
      var f = c.render(), e = d.childContextTypes;
      if (null !== e && void 0 !== e) {
        var g = b.legacyContext;
        if ("function" !== typeof c.getChildContext) d = g;
        else {
          c = c.getChildContext();
          for (var h in c) if (!(h in e)) throw Error(k(108, jc(d) || "Unknown", h));
          d = N({}, g, c);
        }
        b.legacyContext = d;
        Z(a, b, f);
        b.legacyContext = g;
      } else Z(a, b, f);
    }
    function Yc(a, b) {
      if (a && a.defaultProps) {
        b = N({}, b);
        a = a.defaultProps;
        for (var c in a) void 0 === b[c] && (b[c] = a[c]);
        return b;
      }
      return b;
    }
    function Zc(a, b, c, d, f) {
      if ("function" === typeof c) if (c.prototype && c.prototype.isReactComponent) {
        f = lc(c, b.legacyContext);
        var e = c.contextType;
        e = new c(d, "object" === typeof e && null !== e ? e._currentValue : f);
        rc(e, c, d, f);
        Xc(a, b, e, c);
      } else {
        e = lc(c, b.legacyContext);
        f = Wc(a, b, c, d, e);
        var g = 0 !== U;
        if ("object" === typeof f && null !== f && "function" === typeof f.render && void 0 === f.$$typeof) rc(f, c, d, e), Xc(a, b, f, c);
        else if (g) {
          d = b.treeContext;
          b.treeContext = tc(d, 1, 0);
          try {
            Z(a, b, f);
          } finally {
            b.treeContext = d;
          }
        } else Z(a, b, f);
      }
      else if ("string" === typeof c) {
        f = b.blockedSegment;
        e = Sa(f.chunks, c, d, a.responseState, f.formatContext);
        f.lastPushedText = false;
        g = f.formatContext;
        f.formatContext = Ba(g, c, d);
        $c(a, b, e);
        f.formatContext = g;
        switch (c) {
          case "area":
          case "base":
          case "br":
          case "col":
          case "embed":
          case "hr":
          case "img":
          case "input":
          case "keygen":
          case "link":
          case "meta":
          case "param":
          case "source":
          case "track":
          case "wbr":
            break;
          default:
            f.chunks.push(Ta, u(c), Ua);
        }
        f.lastPushedText = false;
      } else {
        switch (c) {
          case gc:
          case fc:
          case Wb:
          case Xb:
          case Vb:
            Z(a, b, d.children);
            return;
          case bc:
            Z(a, b, d.children);
            return;
          case ec:
            throw Error(k(343));
          case ac:
            a: {
              c = b.blockedBoundary;
              f = b.blockedSegment;
              e = d.fallback;
              d = d.children;
              g = /* @__PURE__ */ new Set();
              var h = { id: null, rootSegmentID: -1, parentFlushed: false, pendingTasks: 0, forceClientRender: false, completedSegments: [], byteSize: 0, fallbackAbortableTasks: g, errorDigest: null }, m = Sc(a, f.chunks.length, h, f.formatContext, false, false);
              f.children.push(m);
              f.lastPushedText = false;
              var q = Sc(a, 0, null, f.formatContext, false, false);
              q.parentFlushed = true;
              b.blockedBoundary = h;
              b.blockedSegment = q;
              try {
                if ($c(
                  a,
                  b,
                  d
                ), q.lastPushedText && q.textEmbedded && q.chunks.push(Ca), q.status = 1, ad(h, q), 0 === h.pendingTasks) break a;
              } catch (r2) {
                q.status = 4, h.forceClientRender = true, h.errorDigest = Y(a, r2);
              } finally {
                b.blockedBoundary = c, b.blockedSegment = f;
              }
              b = Tc(a, e, c, m, g, b.legacyContext, b.context, b.treeContext);
              a.pingedTasks.push(b);
            }
            return;
        }
        if ("object" === typeof c && null !== c) switch (c.$$typeof) {
          case $b:
            d = Wc(a, b, c.render, d, f);
            if (0 !== U) {
              c = b.treeContext;
              b.treeContext = tc(c, 1, 0);
              try {
                Z(a, b, d);
              } finally {
                b.treeContext = c;
              }
            } else Z(a, b, d);
            return;
          case cc:
            c = c.type;
            d = Yc(c, d);
            Zc(a, b, c, d, f);
            return;
          case Yb:
            f = d.children;
            c = c._context;
            d = d.value;
            e = c._currentValue;
            c._currentValue = d;
            g = O;
            O = d = { parent: g, depth: null === g ? 0 : g.depth + 1, context: c, parentValue: e, value: d };
            b.context = d;
            Z(a, b, f);
            a = O;
            if (null === a) throw Error(k(403));
            d = a.parentValue;
            a.context._currentValue = d === hc ? a.context._defaultValue : d;
            a = O = a.parent;
            b.context = a;
            return;
          case Zb:
            d = d.children;
            d = d(c._currentValue);
            Z(a, b, d);
            return;
          case dc:
            f = c._init;
            c = f(c._payload);
            d = Yc(c, d);
            Zc(a, b, c, d, void 0);
            return;
        }
        throw Error(k(
          130,
          null == c ? c : typeof c,
          ""
        ));
      }
    }
    function Z(a, b, c) {
      b.node = c;
      if ("object" === typeof c && null !== c) {
        switch (c.$$typeof) {
          case Tb:
            Zc(a, b, c.type, c.props, c.ref);
            return;
          case Ub:
            throw Error(k(257));
          case dc:
            var d = c._init;
            c = d(c._payload);
            Z(a, b, c);
            return;
        }
        if (ra(c)) {
          bd(a, b, c);
          return;
        }
        null === c || "object" !== typeof c ? d = null : (d = ic && c[ic] || c["@@iterator"], d = "function" === typeof d ? d : null);
        if (d && (d = d.call(c))) {
          c = d.next();
          if (!c.done) {
            var f = [];
            do
              f.push(c.value), c = d.next();
            while (!c.done);
            bd(a, b, f);
          }
          return;
        }
        a = Object.prototype.toString.call(c);
        throw Error(k(31, "[object Object]" === a ? "object with keys {" + Object.keys(c).join(", ") + "}" : a));
      }
      "string" === typeof c ? (d = b.blockedSegment, d.lastPushedText = Da(b.blockedSegment.chunks, c, a.responseState, d.lastPushedText)) : "number" === typeof c && (d = b.blockedSegment, d.lastPushedText = Da(b.blockedSegment.chunks, "" + c, a.responseState, d.lastPushedText));
    }
    function bd(a, b, c) {
      for (var d = c.length, f = 0; f < d; f++) {
        var e = b.treeContext;
        b.treeContext = tc(e, d, f);
        try {
          $c(a, b, c[f]);
        } finally {
          b.treeContext = e;
        }
      }
    }
    function $c(a, b, c) {
      var d = b.blockedSegment.formatContext, f = b.legacyContext, e = b.context;
      try {
        return Z(a, b, c);
      } catch (m) {
        if (Gc(), "object" === typeof m && null !== m && "function" === typeof m.then) {
          c = m;
          var g = b.blockedSegment, h = Sc(a, g.chunks.length, null, g.formatContext, g.lastPushedText, true);
          g.children.push(h);
          g.lastPushedText = false;
          a = Tc(a, b.node, b.blockedBoundary, h, b.abortSet, b.legacyContext, b.context, b.treeContext).ping;
          c.then(a, a);
          b.blockedSegment.formatContext = d;
          b.legacyContext = f;
          b.context = e;
          Q(e);
        } else throw b.blockedSegment.formatContext = d, b.legacyContext = f, b.context = e, Q(e), m;
      }
    }
    function cd(a) {
      var b = a.blockedBoundary;
      a = a.blockedSegment;
      a.status = 3;
      dd(this, b, a);
    }
    function ed(a, b, c) {
      var d = a.blockedBoundary;
      a.blockedSegment.status = 3;
      null === d ? (b.allPendingTasks--, 2 !== b.status && (b.status = 2, null !== b.destination && b.destination.close())) : (d.pendingTasks--, d.forceClientRender || (d.forceClientRender = true, a = void 0 === c ? Error(k(432)) : c, d.errorDigest = b.onError(a), d.parentFlushed && b.clientRenderedBoundaries.push(d)), d.fallbackAbortableTasks.forEach(function(a2) {
        return ed(a2, b, c);
      }), d.fallbackAbortableTasks.clear(), b.allPendingTasks--, 0 === b.allPendingTasks && (d = b.onAllReady, d()));
    }
    function ad(a, b) {
      if (0 === b.chunks.length && 1 === b.children.length && null === b.children[0].boundary) {
        var c = b.children[0];
        c.id = b.id;
        c.parentFlushed = true;
        1 === c.status && ad(a, c);
      } else a.completedSegments.push(b);
    }
    function dd(a, b, c) {
      if (null === b) {
        if (c.parentFlushed) {
          if (null !== a.completedRootSegment) throw Error(k(389));
          a.completedRootSegment = c;
        }
        a.pendingRootTasks--;
        0 === a.pendingRootTasks && (a.onShellError = X, b = a.onShellReady, b());
      } else b.pendingTasks--, b.forceClientRender || (0 === b.pendingTasks ? (c.parentFlushed && 1 === c.status && ad(b, c), b.parentFlushed && a.completedBoundaries.push(b), b.fallbackAbortableTasks.forEach(cd, a), b.fallbackAbortableTasks.clear()) : c.parentFlushed && 1 === c.status && (ad(b, c), 1 === b.completedSegments.length && b.parentFlushed && a.partialBoundaries.push(b)));
      a.allPendingTasks--;
      0 === a.allPendingTasks && (a = a.onAllReady, a());
    }
    function Uc(a) {
      if (2 !== a.status) {
        var b = O, c = Pc.current;
        Pc.current = Oc;
        var d = Nc;
        Nc = a.responseState;
        try {
          var f = a.pingedTasks, e;
          for (e = 0; e < f.length; e++) {
            var g = f[e];
            var h = a, m = g.blockedSegment;
            if (0 === m.status) {
              Q(g.context);
              try {
                Z(h, g, g.node), m.lastPushedText && m.textEmbedded && m.chunks.push(Ca), g.abortSet.delete(g), m.status = 1, dd(h, g.blockedBoundary, m);
              } catch (G) {
                if (Gc(), "object" === typeof G && null !== G && "function" === typeof G.then) {
                  var q = g.ping;
                  G.then(q, q);
                } else {
                  g.abortSet.delete(g);
                  m.status = 4;
                  var r2 = g.blockedBoundary, v = G, A = Y(h, v);
                  null === r2 ? Vc(h, v) : (r2.pendingTasks--, r2.forceClientRender || (r2.forceClientRender = true, r2.errorDigest = A, r2.parentFlushed && h.clientRenderedBoundaries.push(r2)));
                  h.allPendingTasks--;
                  if (0 === h.allPendingTasks) {
                    var F = h.onAllReady;
                    F();
                  }
                }
              } finally {
              }
            }
          }
          f.splice(0, e);
          null !== a.destination && fd(a, a.destination);
        } catch (G) {
          Y(a, G), Vc(a, G);
        } finally {
          Nc = d, Pc.current = c, c === Oc && Q(b);
        }
      }
    }
    function gd(a, b, c) {
      c.parentFlushed = true;
      switch (c.status) {
        case 0:
          var d = c.id = a.nextSegmentId++;
          c.lastPushedText = false;
          c.textEmbedded = false;
          a = a.responseState;
          p(b, Va);
          p(b, a.placeholderPrefix);
          a = u(d.toString(16));
          p(b, a);
          return t(b, Wa);
        case 1:
          c.status = 2;
          var f = true;
          d = c.chunks;
          var e = 0;
          c = c.children;
          for (var g = 0; g < c.length; g++) {
            for (f = c[g]; e < f.index; e++) p(b, d[e]);
            f = hd(a, b, f);
          }
          for (; e < d.length - 1; e++) p(b, d[e]);
          e < d.length && (f = t(b, d[e]));
          return f;
        default:
          throw Error(k(390));
      }
    }
    function hd(a, b, c) {
      var d = c.boundary;
      if (null === d) return gd(a, b, c);
      d.parentFlushed = true;
      if (d.forceClientRender) d = d.errorDigest, t(b, $a), p(b, bb), d && (p(b, db), p(b, u(C(d))), p(b, cb)), t(b, eb), gd(a, b, c);
      else if (0 < d.pendingTasks) {
        d.rootSegmentID = a.nextSegmentId++;
        0 < d.completedSegments.length && a.partialBoundaries.push(d);
        var f = a.responseState;
        var e = f.nextSuspenseID++;
        f = w(f.boundaryPrefix + e.toString(16));
        d = d.id = f;
        fb(b, a.responseState, d);
        gd(a, b, c);
      } else if (d.byteSize > a.progressiveChunkSize) d.rootSegmentID = a.nextSegmentId++, a.completedBoundaries.push(d), fb(b, a.responseState, d.id), gd(a, b, c);
      else {
        t(b, Xa);
        c = d.completedSegments;
        if (1 !== c.length) throw Error(k(391));
        hd(a, b, c[0]);
      }
      return t(b, ab);
    }
    function id(a, b, c) {
      Bb(b, a.responseState, c.formatContext, c.id);
      hd(a, b, c);
      return Cb(b, c.formatContext);
    }
    function jd(a, b, c) {
      for (var d = c.completedSegments, f = 0; f < d.length; f++) kd(a, b, c, d[f]);
      d.length = 0;
      a = a.responseState;
      d = c.id;
      c = c.rootSegmentID;
      p(b, a.startInlineScript);
      a.sentCompleteBoundaryFunction ? p(b, Jb) : (a.sentCompleteBoundaryFunction = true, p(b, Ib));
      if (null === d) throw Error(k(395));
      c = u(c.toString(16));
      p(b, d);
      p(b, Kb);
      p(b, a.segmentPrefix);
      p(b, c);
      return t(b, Lb);
    }
    function kd(a, b, c, d) {
      if (2 === d.status) return true;
      var f = d.id;
      if (-1 === f) {
        if (-1 === (d.id = c.rootSegmentID)) throw Error(k(392));
        return id(a, b, d);
      }
      id(a, b, d);
      a = a.responseState;
      p(b, a.startInlineScript);
      a.sentCompleteSegmentFunction ? p(b, Eb) : (a.sentCompleteSegmentFunction = true, p(b, Db));
      p(b, a.segmentPrefix);
      f = u(f.toString(16));
      p(b, f);
      p(b, Gb);
      p(b, a.placeholderPrefix);
      p(b, f);
      return t(b, Hb);
    }
    function fd(a, b) {
      l = new Uint8Array(512);
      n = 0;
      try {
        var c = a.completedRootSegment;
        if (null !== c && 0 === a.pendingRootTasks) {
          hd(a, b, c);
          a.completedRootSegment = null;
          var d = a.responseState.bootstrapChunks;
          for (c = 0; c < d.length - 1; c++) p(b, d[c]);
          c < d.length && t(b, d[c]);
        }
        var f = a.clientRenderedBoundaries, e;
        for (e = 0; e < f.length; e++) {
          var g = f[e];
          d = b;
          var h = a.responseState, m = g.id, q = g.errorDigest, r2 = g.errorMessage, v = g.errorComponentStack;
          p(d, h.startInlineScript);
          h.sentClientRenderFunction ? p(d, Nb) : (h.sentClientRenderFunction = true, p(
            d,
            Mb
          ));
          if (null === m) throw Error(k(395));
          p(d, m);
          p(d, Ob);
          if (q || r2 || v) p(d, Qb), p(d, u(Sb(q || "")));
          if (r2 || v) p(d, Qb), p(d, u(Sb(r2 || "")));
          v && (p(d, Qb), p(d, u(Sb(v))));
          if (!t(d, Pb)) {
            a.destination = null;
            e++;
            f.splice(0, e);
            return;
          }
        }
        f.splice(0, e);
        var A = a.completedBoundaries;
        for (e = 0; e < A.length; e++) if (!jd(a, b, A[e])) {
          a.destination = null;
          e++;
          A.splice(0, e);
          return;
        }
        A.splice(0, e);
        ba(b);
        l = new Uint8Array(512);
        n = 0;
        var F = a.partialBoundaries;
        for (e = 0; e < F.length; e++) {
          var G = F[e];
          a: {
            f = a;
            g = b;
            var ma = G.completedSegments;
            for (h = 0; h < ma.length; h++) if (!kd(
              f,
              g,
              G,
              ma[h]
            )) {
              h++;
              ma.splice(0, h);
              var Fb = false;
              break a;
            }
            ma.splice(0, h);
            Fb = true;
          }
          if (!Fb) {
            a.destination = null;
            e++;
            F.splice(0, e);
            return;
          }
        }
        F.splice(0, e);
        var na = a.completedBoundaries;
        for (e = 0; e < na.length; e++) if (!jd(a, b, na[e])) {
          a.destination = null;
          e++;
          na.splice(0, e);
          return;
        }
        na.splice(0, e);
      } finally {
        ba(b), 0 === a.allPendingTasks && 0 === a.pingedTasks.length && 0 === a.clientRenderedBoundaries.length && 0 === a.completedBoundaries.length && b.close();
      }
    }
    function ld(a, b) {
      try {
        var c = a.abortableTasks;
        c.forEach(function(c2) {
          return ed(c2, a, b);
        });
        c.clear();
        null !== a.destination && fd(a, a.destination);
      } catch (d) {
        Y(a, d), Vc(a, d);
      }
    }
    exports.renderToReadableStream = function(a, b) {
      return new Promise(function(c, d) {
        var f, e, g = new Promise(function(a2, b2) {
          e = a2;
          f = b2;
        }), h = Rc(a, za(b ? b.identifierPrefix : void 0, b ? b.nonce : void 0, b ? b.bootstrapScriptContent : void 0, b ? b.bootstrapScripts : void 0, b ? b.bootstrapModules : void 0), Aa(b ? b.namespaceURI : void 0), b ? b.progressiveChunkSize : void 0, b ? b.onError : void 0, e, function() {
          var a2 = new ReadableStream({ type: "bytes", pull: function(a3) {
            if (1 === h.status) h.status = 2, da(a3, h.fatalError);
            else if (2 !== h.status && null === h.destination) {
              h.destination = a3;
              try {
                fd(h, a3);
              } catch (A) {
                Y(h, A), Vc(h, A);
              }
            }
          }, cancel: function() {
            ld(h);
          } }, { highWaterMark: 0 });
          a2.allReady = g;
          c(a2);
        }, function(a2) {
          g.catch(function() {
          });
          d(a2);
        }, f);
        if (b && b.signal) {
          var m = b.signal, q = function() {
            ld(h, m.reason);
            m.removeEventListener("abort", q);
          };
          m.addEventListener("abort", q);
        }
        Uc(h);
      });
    };
    exports.version = "18.3.1";
  }
});

// node_modules/react-dom/server.browser.js
var require_server_browser = __commonJS({
  "node_modules/react-dom/server.browser.js"(exports) {
    "use strict";
    var l;
    var s;
    if (true) {
      l = require_react_dom_server_legacy_browser_production_min();
      s = require_react_dom_server_browser_production_min();
    } else {
      l = null;
      s = null;
    }
    exports.version = l.version;
    exports.renderToString = l.renderToString;
    exports.renderToStaticMarkup = l.renderToStaticMarkup;
    exports.renderToNodeStream = l.renderToNodeStream;
    exports.renderToStaticNodeStream = l.renderToStaticNodeStream;
    exports.renderToReadableStream = s.renderToReadableStream;
  }
});

// node_modules/react/cjs/react-jsx-runtime.production.min.js
var require_react_jsx_runtime_production_min = __commonJS({
  "node_modules/react/cjs/react-jsx-runtime.production.min.js"(exports) {
    "use strict";
    var f = require_react();
    var k = Symbol.for("react.element");
    var l = Symbol.for("react.fragment");
    var m = Object.prototype.hasOwnProperty;
    var n = f.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner;
    var p = { key: true, ref: true, __self: true, __source: true };
    function q(c, a, g) {
      var b, d = {}, e = null, h = null;
      void 0 !== g && (e = "" + g);
      void 0 !== a.key && (e = "" + a.key);
      void 0 !== a.ref && (h = a.ref);
      for (b in a) m.call(a, b) && !p.hasOwnProperty(b) && (d[b] = a[b]);
      if (c && c.defaultProps) for (b in a = c.defaultProps, a) void 0 === d[b] && (d[b] = a[b]);
      return { $$typeof: k, type: c, key: e, ref: h, props: d, _owner: n.current };
    }
    exports.Fragment = l;
    exports.jsx = q;
    exports.jsxs = q;
  }
});

// node_modules/react/jsx-runtime.js
var require_jsx_runtime = __commonJS({
  "node_modules/react/jsx-runtime.js"(exports, module) {
    "use strict";
    if (true) {
      module.exports = require_react_jsx_runtime_production_min();
    } else {
      module.exports = null;
    }
  }
});

// node_modules/zod/v3/external.js
var external_exports = {};
__export(external_exports, {
  BRAND: () => BRAND,
  DIRTY: () => DIRTY,
  EMPTY_PATH: () => EMPTY_PATH,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  OK: () => OK,
  ParseStatus: () => ParseStatus,
  Schema: () => ZodType,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBigInt: () => ZodBigInt,
  ZodBoolean: () => ZodBoolean,
  ZodBranded: () => ZodBranded,
  ZodCatch: () => ZodCatch,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodEffects: () => ZodEffects,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNativeEnum: () => ZodNativeEnum,
  ZodNever: () => ZodNever,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodParsedType: () => ZodParsedType,
  ZodPipeline: () => ZodPipeline,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSchema: () => ZodType,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodSymbol: () => ZodSymbol,
  ZodTransformer: () => ZodEffects,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  addIssueToContext: () => addIssueToContext,
  any: () => anyType,
  array: () => arrayType,
  bigint: () => bigIntType,
  boolean: () => booleanType,
  coerce: () => coerce,
  custom: () => custom,
  date: () => dateType,
  datetimeRegex: () => datetimeRegex,
  defaultErrorMap: () => en_default,
  discriminatedUnion: () => discriminatedUnionType,
  effect: () => effectsType,
  enum: () => enumType,
  function: () => functionType,
  getErrorMap: () => getErrorMap,
  getParsedType: () => getParsedType,
  instanceof: () => instanceOfType,
  intersection: () => intersectionType,
  isAborted: () => isAborted,
  isAsync: () => isAsync,
  isDirty: () => isDirty,
  isValid: () => isValid,
  late: () => late,
  lazy: () => lazyType,
  literal: () => literalType,
  makeIssue: () => makeIssue,
  map: () => mapType,
  nan: () => nanType,
  nativeEnum: () => nativeEnumType,
  never: () => neverType,
  null: () => nullType,
  nullable: () => nullableType,
  number: () => numberType,
  object: () => objectType,
  objectUtil: () => objectUtil,
  oboolean: () => oboolean,
  onumber: () => onumber,
  optional: () => optionalType,
  ostring: () => ostring,
  pipeline: () => pipelineType,
  preprocess: () => preprocessType,
  promise: () => promiseType,
  quotelessJson: () => quotelessJson,
  record: () => recordType,
  set: () => setType,
  setErrorMap: () => setErrorMap,
  strictObject: () => strictObjectType,
  string: () => stringType,
  symbol: () => symbolType,
  transformer: () => effectsType,
  tuple: () => tupleType,
  undefined: () => undefinedType,
  union: () => unionType,
  unknown: () => unknownType,
  util: () => util,
  void: () => voidType
});

// node_modules/zod/v3/helpers/util.js
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj = {};
    for (const item of items) {
      obj[item] = item;
    }
    return obj;
  };
  util2.getValidEnumValues = (obj) => {
    const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj) => {
    return util2.objectKeys(obj).map(function(e) {
      return obj[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
};

// node_modules/zod/v3/ZodError.js
var ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
var quotelessJson = (obj) => {
  const json = JSON.stringify(obj, null, 2);
  return json.replace(/"([^"]+)":/g, "$1:");
};
var ZodError = class _ZodError extends Error {
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = (error) => {
      for (const issue of error.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    };
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof _ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
};
ZodError.create = (issues) => {
  const error = new ZodError(issues);
  return error;
};

// node_modules/zod/v3/locales/en.js
var errorMap = (issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
};
var en_default = errorMap;

// node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}

// node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = (params) => {
  const { data, path, errorMaps, issueData } = params;
  const fullPath = [...path, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage
  };
};
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === en_default ? void 0 : en_default
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
var ParseStatus = class _ParseStatus {
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return _ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
};
var INVALID = Object.freeze({
  status: "aborted"
});
var DIRTY = (value) => ({ status: "dirty", value });
var OK = (value) => ({ status: "valid", value });
var isAborted = (x) => x.status === "aborted";
var isDirty = (x) => x.status === "dirty";
var isValid = (x) => x.status === "valid";
var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

// node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));

// node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
  constructor(parent, value, path, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
};
var handleResult = (ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error = new ZodError(ctx.common.issues);
        this._error = error;
        return this._error;
      }
    };
  }
};
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = (iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  };
  return { errorMap: customMap, description };
}
var ZodType = class {
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: params?.async ?? false,
        contextualErrorMap: params?.errorMap
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err) {
        if (err?.message?.toLowerCase()?.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params?.errorMap,
        async: true
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = (val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    };
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = () => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      });
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: (data) => this["~validate"](data)
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
  if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && decoded?.typ !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
function isValidCidr(ip, version) {
  if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
var ZodString = class _ZodString extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      offset: options?.offset ?? false,
      local: options?.local ?? false,
      ...errorUtil.errToObj(options?.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      ...errorUtil.errToObj(options?.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options?.position,
      ...errorUtil.errToObj(options?.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
var ZodNumber = class _ZodNumber extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max);
  }
};
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodBigInt = class _ZodBigInt extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
var ZodBoolean = class extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodDate = class _ZodDate extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new _ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min != null ? new Date(min) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
};
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: params?.coerce || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
var ZodSymbol = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
var ZodUndefined = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
var ZodNull = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
var ZodAny = class extends ZodType {
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
var ZodUnknown = class extends ZodType {
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
var ZodNever = class extends ZodType {
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
};
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
var ZodVoid = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
var ZodArray = class _ZodArray extends ZodType {
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new _ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new _ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new _ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
var ZodObject = class _ZodObject extends ZodType {
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") {
      } else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: (issue, ctx) => {
          const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }
      } : {}
    });
  }
  strip() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new _ZodObject({
      ...this._def,
      shape: () => ({
        ...this._def.shape(),
        ...augmentation
      })
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new _ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: () => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index) {
    return new _ZodObject({
      ...this._def,
      catchall: index
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
};
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
var ZodUnion = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
};
ZodUnion.create = (types, params) => {
  return new ZodUnion({
    options: types,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
var getDiscriminator = (type) => {
  if (type instanceof ZodLazy) {
    return getDiscriminator(type.schema);
  } else if (type instanceof ZodEffects) {
    return getDiscriminator(type.innerType());
  } else if (type instanceof ZodLiteral) {
    return [type.value];
  } else if (type instanceof ZodEnum) {
    return type.options;
  } else if (type instanceof ZodNativeEnum) {
    return util.objectValues(type.enum);
  } else if (type instanceof ZodDefault) {
    return getDiscriminator(type._def.innerType);
  } else if (type instanceof ZodUndefined) {
    return [void 0];
  } else if (type instanceof ZodNull) {
    return [null];
  } else if (type instanceof ZodOptional) {
    return [void 0, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodNullable) {
    return [null, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodBranded) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodReadonly) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodCatch) {
    return getDiscriminator(type._def.innerType);
  } else {
    return [];
  }
};
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const discriminator = this.discriminator;
    const discriminatorValue = ctx.data[discriminator];
    const option = this.optionsMap.get(discriminatorValue);
    if (!option) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union_discriminator,
        options: Array.from(this.optionsMap.keys()),
        path: [discriminator]
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return option._parseAsync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    } else {
      return option._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    }
  }
  get discriminator() {
    return this._def.discriminator;
  }
  get options() {
    return this._def.options;
  }
  get optionsMap() {
    return this._def.optionsMap;
  }
  /**
   * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
   * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
   * have a different value for each object in the union.
   * @param discriminator the name of the discriminator property
   * @param types an array of object schemas
   * @param params
   */
  static create(discriminator, options, params) {
    const optionsMap = /* @__PURE__ */ new Map();
    for (const type of options) {
      const discriminatorValues = getDiscriminator(type.shape[discriminator]);
      if (!discriminatorValues.length) {
        throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
      }
      for (const value of discriminatorValues) {
        if (optionsMap.has(value)) {
          throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
        }
        optionsMap.set(value, type);
      }
    }
    return new _ZodDiscriminatedUnion({
      typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
      discriminator,
      options,
      optionsMap,
      ...processCreateParams(params)
    });
  }
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
var ZodIntersection = class extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = (parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    };
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
};
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
var ZodTuple = class _ZodTuple extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new _ZodTuple({
      ...this._def,
      rest
    });
  }
};
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
var ZodRecord = class _ZodRecord extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new _ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new _ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
};
var ZodMap = class extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
};
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
var ZodSet = class _ZodSet extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new _ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new _ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
var ZodFunction = class _ZodFunction extends ZodType {
  constructor() {
    super(...arguments);
    this.validate = this.implement;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.function) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.function,
        received: ctx.parsedType
      });
      return INVALID;
    }
    function makeArgsIssue(args, error) {
      return makeIssue({
        data: args,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_arguments,
          argumentsError: error
        }
      });
    }
    function makeReturnsIssue(returns, error) {
      return makeIssue({
        data: returns,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_return_type,
          returnTypeError: error
        }
      });
    }
    const params = { errorMap: ctx.common.contextualErrorMap };
    const fn = ctx.data;
    if (this._def.returns instanceof ZodPromise) {
      const me = this;
      return OK(async function(...args) {
        const error = new ZodError([]);
        const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
          error.addIssue(makeArgsIssue(args, e));
          throw error;
        });
        const result = await Reflect.apply(fn, this, parsedArgs);
        const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
          error.addIssue(makeReturnsIssue(result, e));
          throw error;
        });
        return parsedReturns;
      });
    } else {
      const me = this;
      return OK(function(...args) {
        const parsedArgs = me._def.args.safeParse(args, params);
        if (!parsedArgs.success) {
          throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
        }
        const result = Reflect.apply(fn, this, parsedArgs.data);
        const parsedReturns = me._def.returns.safeParse(result, params);
        if (!parsedReturns.success) {
          throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
        }
        return parsedReturns.data;
      });
    }
  }
  parameters() {
    return this._def.args;
  }
  returnType() {
    return this._def.returns;
  }
  args(...items) {
    return new _ZodFunction({
      ...this._def,
      args: ZodTuple.create(items).rest(ZodUnknown.create())
    });
  }
  returns(returnType) {
    return new _ZodFunction({
      ...this._def,
      returns: returnType
    });
  }
  implement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  strictImplement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  static create(args, returns, params) {
    return new _ZodFunction({
      args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
      returns: returns || ZodUnknown.create(),
      typeName: ZodFirstPartyTypeKind.ZodFunction,
      ...processCreateParams(params)
    });
  }
};
var ZodLazy = class extends ZodType {
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
};
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
var ZodLiteral = class extends ZodType {
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
};
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
var ZodEnum = class _ZodEnum extends ZodType {
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values, newDef = this._def) {
    return _ZodEnum.create(values, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values, newDef = this._def) {
    return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
};
ZodNativeEnum.create = (values, params) => {
  return new ZodNativeEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
var ZodPromise = class extends ZodType {
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
};
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
var ZodEffects = class extends ZodType {
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: (arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      },
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = (acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      };
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
};
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
var ZodOptional = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
var ZodNullable = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
var ZodDefault = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
};
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
var ZodCatch = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
};
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
var ZodNaN = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
};
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
var BRAND = Symbol("zod_brand");
var ZodBranded = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
};
var ZodPipeline = class _ZodPipeline extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      };
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new _ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
};
var ZodReadonly = class extends ZodType {
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = (data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    };
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
function cleanParams(params, data) {
  const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
  const p2 = typeof p === "string" ? { message: p } : p;
  return p2;
}
function custom(check, _params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      const r2 = check(data);
      if (r2 instanceof Promise) {
        return r2.then((r3) => {
          if (!r3) {
            const params = cleanParams(_params, data);
            const _fatal = params.fatal ?? fatal ?? true;
            ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
          }
        });
      }
      if (!r2) {
        const params = cleanParams(_params, data);
        const _fatal = params.fatal ?? fatal ?? true;
        ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
      }
      return;
    });
  return ZodAny.create();
}
var late = {
  object: ZodObject.lazycreate
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = (cls, params = {
  message: `Input not instance of ${cls.name}`
}) => custom((data) => data instanceof cls, params);
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = () => stringType().optional();
var onumber = () => numberType().optional();
var oboolean = () => booleanType().optional();
var coerce = {
  string: ((arg) => ZodString.create({ ...arg, coerce: true })),
  number: ((arg) => ZodNumber.create({ ...arg, coerce: true })),
  boolean: ((arg) => ZodBoolean.create({
    ...arg,
    coerce: true
  })),
  bigint: ((arg) => ZodBigInt.create({ ...arg, coerce: true })),
  date: ((arg) => ZodDate.create({ ...arg, coerce: true }))
};
var NEVER = INVALID;

// src/lib/toggledLayoutRegistry.ts
var TOGGLED_LAYOUT_IDS = [
  "hero",
  "split",
  "type",
  "grid",
  "promo",
  "quote",
  "photo",
  "slots",
  "treatment",
  "proof",
  "checklist",
  "voucher",
  "notice",
  "menu"
];
var TOGGLED_THEME_IDS = ["studio-minimal", "downtown-muse", "night-luxe", "editorial-luxury"];
var LAYOUT_SET = new Set(TOGGLED_LAYOUT_IDS);
var THEME_SET = new Set(TOGGLED_THEME_IDS);
function parseToggledLayoutType(layoutType) {
  if (typeof layoutType !== "string") return null;
  const m = layoutType.trim().match(/^toggled:([^:]+):([^:]+)$/i);
  if (!m) return null;
  const layout = m[1].toLowerCase();
  const theme = m[2].toLowerCase();
  if (!LAYOUT_SET.has(layout) || !THEME_SET.has(theme)) return null;
  return { layout, theme };
}
function toggledDataFieldTextMap(layout, row) {
  const headline = String(row.header_text ?? "");
  const sub = String(row.description_text ?? "");
  const cta = String(row.cta_text ?? "");
  const intro = String(row.intro_text ?? "");
  const content = String(row.content_text ?? "");
  const label = String(row.label_text ?? "");
  switch (layout) {
    case "hero":
      return { badge: intro, headline, subheading: sub, cta };
    case "split":
      return { eyebrow: intro, headline, body: sub, subheading: "", cta };
    case "type": {
      const eyebrow = intro;
      const caption = intro ? sub : content;
      return { eyebrow, headline, caption, subheading: "", cta };
    }
    case "grid":
      return {
        headline: "",
        subheading: "",
        cta,
        moodboardEyebrow: intro,
        moodboardTitle: headline || label
      };
    case "promo":
      return { eyebrow: intro, headline, subheading: sub, cta };
    case "quote":
      return { eyebrow: intro, headline, subheading: sub, cta };
    case "photo":
    case "treatment":
    case "proof":
    case "checklist":
    case "voucher":
    case "notice":
    case "menu":
    case "slots":
      return { eyebrow: intro || label, headline, subheading: sub || content, cta };
    default:
      return { headline, subheading: sub, cta };
  }
}

// src/themes/downtownMuse.ts
var downtownMuse = {
  id: "downtown-muse",
  name: "Downtown Muse",
  background: "#FFFFFF",
  text: "#0A0A0A",
  mutedText: "#525252",
  accent: "#FF4FA2",
  surface: "#FFFFFF",
  border: "#E5E5E5",
  heroOverlay: "linear-gradient(to top, rgba(0,0,0,0.52), transparent)",
  quoteOverlay: "rgba(0,0,0,0.4)",
  radiusCard: "28px",
  radiusInner: "20px",
  cardShadow: "0 12px 28px -8px rgba(0, 0, 0, 0.12)",
  borderWidthClass: "border",
  spacing: { outer: 0, inner: 22 },
  image: { brightness: 0.98, contrast: 1.06, saturation: 0.88, blur: 0 },
  typography: {
    display: "font-semibold uppercase tracking-[-0.05em] text-4xl leading-[0.92] sm:text-5xl md:text-6xl",
    heading: "font-semibold uppercase tracking-[-0.04em] text-2xl leading-tight sm:text-3xl md:text-4xl",
    body: "text-sm font-normal leading-relaxed text-neutral-600 sm:text-base",
    eyebrow: "text-[10px] font-semibold uppercase tracking-[0.28em] text-neutral-500"
  },
  headingClass: "font-black uppercase tracking-[-0.06em]",
  bodyClass: "font-medium leading-relaxed",
  eyebrowClass: "uppercase tracking-[0.22em] text-[10px] font-bold",
  quoteClass: "font-semibold uppercase tracking-[-0.06em] leading-[0.9]",
  splitTextPanelBg: "#FFFFFF",
  moodboardLabelBg: "#0A0A0A",
  moodboardLabelText: "#ffffff",
  promoImageOpacity: 0.18,
  promoVariant: "fullbleed",
  promoCardBackground: "#0A0A0A",
  promoTitleColor: "#FF4FA2",
  ctaBackground: "#ffffff",
  ctaText: "#0A0A0A",
  ctaRadiusClass: "rounded-full",
  cta: { enabled: true, className: "text-xs uppercase tracking-[0.2em] px-5 py-3 font-semibold" },
  eyebrowStyle: { className: "text-white" },
  heroBadge: {
    label: "New Drop",
    className: "rounded-full border-2 border-black bg-[#FF4FA2] px-[20px] py-[10px] text-[22px] font-semibold uppercase tracking-[0.22em] text-white"
  },
  typographyStripe: null,
  moodboardImageRadius: "16px",
  promoHeaderAccentDot: true,
  promoMetaChip: null,
  promoSubtitleForeground: "rgba(255,255,255,0.62)",
  promoHeaderForeground: "rgba(255,255,255,0.55)",
  quoteForeground: "#ffffff",
  quoteSubtitleForeground: "rgba(255,255,255,0.5)",
  cornerImageBorder: "1px solid rgba(255,255,255,0.35)"
};

// src/themes/editorialLuxury.ts
var editorialLuxury = {
  id: "editorial-luxury",
  name: "Editorial Luxury",
  background: "#090806",
  text: "#F8F2EA",
  mutedText: "#C8B7A0",
  accent: "#C8A765",
  surface: "#F4EFE8",
  border: "#3A3228",
  heroOverlay: "linear-gradient(to top, rgba(9,8,6,0.72), rgba(9,8,6,0.2), transparent)",
  quoteOverlay: "rgba(9,8,6,0.55)",
  radiusCard: "8px",
  radiusInner: "4px",
  cardShadow: "0 32px 70px -30px rgba(0, 0, 0, 0.72)",
  borderWidthClass: "border",
  spacing: { outer: 0, inner: 24 },
  image: { brightness: 1.02, contrast: 1.12, saturation: 0.95, blur: 0 },
  fontFamily: "Playfair Display",
  typography: {
    display: "font-light tracking-[-0.045em] text-5xl leading-[0.88]",
    heading: "font-light tracking-[-0.035em] text-4xl leading-[0.9]",
    body: "font-light leading-relaxed text-base",
    eyebrow: "uppercase tracking-[0.28em] text-xs font-medium"
  },
  headingClass: "font-light tracking-[-0.04em]",
  bodyClass: "font-light leading-relaxed",
  eyebrowClass: "uppercase tracking-[0.28em] text-xs",
  quoteClass: "font-light leading-[0.9] tracking-[-0.04em]",
  splitTextPanelBg: "#F4EFE8",
  moodboardLabelBg: "#090806",
  moodboardLabelText: "#F8F2EA",
  promoImageOpacity: 0.82,
  promoVariant: "fullbleed",
  promoCardBackground: "#090806",
  promoTitleColor: "#F8F2EA",
  ctaBackground: "#C8A765",
  ctaText: "#090806",
  ctaRadiusClass: "rounded-none",
  cta: { enabled: true, className: "text-xs uppercase tracking-[0.24em] px-5 py-3 font-medium" },
  eyebrowStyle: { className: "uppercase tracking-[0.28em]" },
  heroBadge: null,
  typographyStripe: "#C8A765",
  moodboardImageRadius: "4px",
  promoHeaderAccentDot: false,
  promoMetaChip: {
    border: "1px solid rgba(200,167,101,0.45)",
    background: "rgba(9,8,6,0.72)",
    text: "#F8F2EA"
  },
  promoSubtitleForeground: "rgba(248,242,234,0.78)",
  promoHeaderForeground: "#C8A765",
  quoteForeground: "#F8F2EA",
  quoteSubtitleForeground: "rgba(248,242,234,0.68)",
  cornerImageBorder: "1px solid rgba(200,167,101,0.42)",
  textAlign: "left",
  photoDominance: "high",
  logoTreatment: "subtle",
  textCase: "sentence",
  density: "airy",
  referenceInfluence: "high",
  headingScale: "oversized",
  headingWeight: "light",
  letterSpacing: "tight",
  layoutMood: "editorial",
  textPlacement: "caption-strip",
  imageFrameStyle: "full-bleed",
  imageCropStyle: "detail",
  overlayStrength: "soft",
  borderWeight: "hairline",
  brandMarkPosition: "top-right",
  ctaStyle: "label",
  visualWorldId: "editorial_luxury",
  visualWorldConfidence: 90,
  visualWorldNotes: "Neutral black editorial beauty system with restrained metallic accents, full-bleed manicure photography, and refined magazine typography.",
  visualWorldTraits: [
    "full-bleed manicure photography",
    "oversized editorial headings",
    "restrained metallic accents",
    "strong negative space"
  ]
};

// src/themes/nightLuxe.ts
var nightLuxe = {
  id: "night-luxe",
  name: "Night Luxe",
  background: "#181413",
  text: "#F3E7DE",
  mutedText: "#9E7B6A",
  accent: "#D6B09B",
  surface: "#1A1817",
  border: "#3A302B",
  heroOverlay: "linear-gradient(to top, rgba(0,0,0,0.7), rgba(0,0,0,0.2), transparent)",
  quoteOverlay: "rgba(0,0,0,0.55)",
  radiusCard: "32px",
  radiusInner: "22px",
  cardShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
  borderWidthClass: "border",
  spacing: { outer: 0, inner: 20 },
  image: { brightness: 0.96, contrast: 1.04, saturation: 0.92, blur: 0 },
  typography: {
    display: "font-light tracking-[-0.04em] text-3xl leading-[0.95] sm:text-4xl md:text-5xl",
    heading: "font-light tracking-[-0.04em] text-2xl leading-tight sm:text-3xl md:text-4xl",
    body: "font-light leading-relaxed text-sm sm:text-base",
    eyebrow: "uppercase tracking-[0.2em] text-xs font-normal"
  },
  headingClass: "font-light tracking-[-0.04em]",
  bodyClass: "font-light leading-relaxed",
  eyebrowClass: "uppercase tracking-[0.2em] text-xs",
  quoteClass: "font-light leading-[0.92] tracking-[-0.04em] drop-shadow-lg",
  splitTextPanelBg: "linear-gradient(to bottom, #2A211D, #171311)",
  moodboardLabelBg: "#3B2E29",
  moodboardLabelText: "#3B2E29",
  promoImageOpacity: 0.25,
  promoVariant: "fullbleed",
  promoCardBackground: "#120F0E",
  promoTitleColor: "#F3E7DE",
  ctaBackground: "#F3E7DE",
  ctaText: "#120F0E",
  ctaRadiusClass: "rounded-full",
  cta: { enabled: true, className: "text-xs uppercase tracking-[0.18em] px-5 py-3 font-normal" },
  eyebrowStyle: { className: "text-white/80" },
  heroBadge: null,
  typographyStripe: null,
  moodboardImageRadius: "18px",
  promoHeaderAccentDot: false,
  promoMetaChip: {
    border: "1px solid rgba(214, 176, 155, 0.3)",
    background: "#2A211D",
    text: "#F3E7DE"
  },
  promoSubtitleForeground: "rgba(255,255,255,0.6)",
  promoHeaderForeground: "#D6B09B",
  quoteForeground: "#F3E7DE",
  quoteSubtitleForeground: "rgba(255,255,255,0.5)",
  cornerImageBorder: "1px solid rgba(255,255,255,0.1)"
};

// src/themes/studioMinimal.ts
var studioMinimal = {
  id: "studio-minimal",
  name: "Studio Minimal",
  background: "#F5F2EB",
  text: "#2D2926",
  mutedText: "#6B625A",
  accent: "#D8CDC0",
  surface: "#F5F2EB",
  border: "#E7E1D8",
  heroOverlay: "linear-gradient(to top, rgba(0,0,0,0.4), transparent)",
  quoteOverlay: "rgba(0,0,0,0.3)",
  radiusCard: "30px",
  radiusInner: "22px",
  cardShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.15)",
  borderWidthClass: "border",
  spacing: { outer: 0, inner: 20 },
  image: { brightness: 1, contrast: 1, saturation: 1, blur: 0 },
  typography: {
    display: "font-light tracking-tight text-4xl leading-none sm:text-5xl md:text-6xl",
    heading: "font-light tracking-tight text-2xl leading-tight sm:text-3xl md:text-4xl",
    body: "font-light leading-relaxed text-sm sm:text-base",
    eyebrow: "font-light uppercase tracking-[0.2em] text-xs"
  },
  headingClass: "font-light tracking-tight",
  bodyClass: "font-light leading-relaxed",
  eyebrowClass: "uppercase tracking-[0.2em] text-xs",
  quoteClass: "font-light leading-[0.95] drop-shadow-sm",
  splitTextPanelBg: "#F5F2EB",
  moodboardLabelBg: "#D8CDC0",
  moodboardLabelText: "#2D2926",
  promoImageOpacity: 1,
  promoVariant: "stacked",
  promoCardBackground: "#F5F2EB",
  promoTitleColor: "#2D2926",
  ctaBackground: "#2D2926",
  ctaText: "#ffffff",
  ctaRadiusClass: "rounded-full",
  cta: { enabled: true, className: "text-xs uppercase tracking-[0.18em] px-5 py-3 font-normal" },
  eyebrowStyle: { className: "text-white/70" },
  heroBadge: null,
  typographyStripe: null,
  moodboardImageRadius: "18px",
  promoHeaderAccentDot: false,
  promoMetaChip: null,
  promoSubtitleForeground: "#6B625A",
  promoHeaderForeground: "#2D2926",
  quoteForeground: "#ffffff",
  quoteSubtitleForeground: "rgba(255,255,255,0.5)",
  cornerImageBorder: "1px solid #E7E1D8"
};

// src/lib/toggledFields.ts
var TOGGLED_THEME_BY_ID = {
  "studio-minimal": studioMinimal,
  "downtown-muse": downtownMuse,
  "night-luxe": nightLuxe,
  "editorial-luxury": editorialLuxury
};
function defaultHeroBadgeLabel(themeId) {
  return TOGGLED_THEME_BY_ID[themeId]?.heroBadge?.label;
}
var toggledFieldsV1Schema = external_exports.object({
  title: external_exports.string().optional(),
  subtitle: external_exports.string().optional(),
  eyebrow: external_exports.string().optional(),
  cta: external_exports.string().optional(),
  meta: external_exports.string().optional(),
  visualRecipeId: external_exports.string().optional(),
  image: external_exports.string().nullable().optional(),
  images: external_exports.array(external_exports.string()).optional(),
  logoUrl: external_exports.string().nullable().optional(),
  instagramHandle: external_exports.string().optional(),
  showHeader: external_exports.boolean().optional(),
  showDescription: external_exports.boolean().optional(),
  showCta: external_exports.boolean().optional(),
  showLogo: external_exports.boolean().optional(),
  showInstagramHandle: external_exports.boolean().optional(),
  layoutSpec: external_exports.unknown().optional(),
  layoutLibraryEntryId: external_exports.string().optional(),
  layoutLibraryRole: external_exports.enum([
    "announcement",
    "promo_availability",
    "image_led_post",
    "educational_tip",
    "testimonial_proof",
    "type_led_statement"
  ]).optional(),
  layoutSpecSource: external_exports.literal("brand_layout_library").optional(),
  layoutLibraryMatchType: external_exports.enum(["exact", "fallback", "none"]).optional(),
  generation: external_exports.record(external_exports.unknown()).optional(),
  vibePackId: external_exports.string().optional(),
  postType: external_exports.string().optional()
});
function firstImageUrl(...candidates) {
  for (const c of candidates) {
    const t = typeof c === "string" ? c.trim() : "";
    if (t) return t;
  }
  return "";
}
function normalizeHandle(v) {
  const t = typeof v === "string" ? v.trim().replace(/^@/, "") : "";
  return t || void 0;
}
function isToggledLayoutId(v) {
  return TOGGLED_LAYOUT_IDS.includes(v);
}
function isToggledThemeId(v) {
  return TOGGLED_THEME_IDS.includes(v);
}
function resolveToggledMarkers(row) {
  const tl = typeof row.toggled_layout_id === "string" ? row.toggled_layout_id.trim().toLowerCase() : "";
  const tt = typeof row.toggled_theme_id === "string" ? row.toggled_theme_id.trim().toLowerCase() : "";
  if (tl && tt && isToggledLayoutId(tl) && isToggledThemeId(tt)) {
    return { layout: tl, theme: tt };
  }
  return parseToggledLayoutType(row.layout_type ?? "");
}
function buildToggledFieldsFromCreativeRow(layout, row) {
  const m = toggledDataFieldTextMap(layout, row);
  const bg = firstImageUrl(row.background_image_url, row.image_a_url);
  const a = firstImageUrl(row.image_a_url, row.background_image_url);
  const b = firstImageUrl(row.image_b_url, row.image_a_url, row.background_image_url);
  const baseVisibility = {
    showHeader: row.show_header !== false,
    showDescription: row.show_description !== false,
    showCta: row.show_cta !== false,
    showLogo: row.show_logo !== false,
    showInstagramHandle: row.show_instagram_handle !== false
  };
  switch (layout) {
    case "hero":
      return {
        ...baseVisibility,
        eyebrow: m.eyebrow ?? "",
        title: m.headline ?? "",
        subtitle: m.subheading ?? "",
        cta: m.cta ?? "",
        image: bg || a,
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? void 0 : normalizeHandle(row.instagram_handle)
      };
    case "split":
      return {
        ...baseVisibility,
        eyebrow: m.eyebrow ?? "",
        title: m.headline ?? "",
        subtitle: m.body ?? m.subheading ?? "",
        image: bg || a,
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? void 0 : normalizeHandle(row.instagram_handle)
      };
    case "type":
      return {
        ...baseVisibility,
        eyebrow: m.eyebrow ?? "",
        title: m.headline ?? "",
        subtitle: m.caption ?? "",
        image: bg || a,
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? void 0 : normalizeHandle(row.instagram_handle)
      };
    case "grid":
      return {
        ...baseVisibility,
        eyebrow: m.moodboardEyebrow ?? "",
        title: m.moodboardTitle ?? "",
        cta: m.cta ?? "",
        image: bg || a,
        images: [a || bg, b || a || bg, bg || a].filter(Boolean),
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? void 0 : normalizeHandle(row.instagram_handle)
      };
    case "promo":
      return {
        ...baseVisibility,
        eyebrow: m.eyebrow ?? "",
        title: m.headline ?? "",
        subtitle: m.subheading ?? "",
        cta: m.cta ?? "",
        image: bg || a,
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? void 0 : normalizeHandle(row.instagram_handle)
      };
    case "quote":
      return {
        ...baseVisibility,
        eyebrow: m.eyebrow ?? "",
        title: m.headline ?? "",
        subtitle: m.subheading ?? "",
        image: bg || a,
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? void 0 : normalizeHandle(row.instagram_handle)
      };
    case "photo":
    case "slots":
    case "treatment":
    case "proof":
    case "checklist":
    case "voucher":
    case "notice":
    case "menu":
      return {
        ...baseVisibility,
        eyebrow: m.eyebrow ?? "",
        title: m.headline ?? "",
        subtitle: m.subheading ?? "",
        cta: m.cta ?? "",
        image: bg || a,
        images: [a || bg, b || a || bg, bg || a].filter(Boolean),
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? void 0 : normalizeHandle(row.instagram_handle)
      };
    default:
      return { ...baseVisibility, title: m.headline ?? "", subtitle: m.subheading ?? "", image: bg };
  }
}
function stripUndefined(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== void 0) out[k] = v;
  }
  return out;
}
function normalizeComparableText(value) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().toLowerCase() : "";
}
function removeDescriptionEyebrowFallback(fields, row) {
  const eyebrow = normalizeComparableText(fields.eyebrow);
  if (!eyebrow) return fields;
  const description = normalizeComparableText(row.description_text);
  const content = normalizeComparableText(row.content_text);
  if (eyebrow !== description && eyebrow !== content) return fields;
  return { ...fields, eyebrow: "" };
}
function mergeToggledFieldsFromCreative(row) {
  const markers = resolveToggledMarkers(row);
  if (!markers) return null;
  const base = buildToggledFieldsFromCreativeRow(markers.layout, row);
  const parsed = toggledFieldsV1Schema.partial().safeParse(row.toggled_fields);
  if (!parsed.success) return withHeroBadgeDefault(base, markers);
  const merged = { ...base, ...stripUndefined(parsed.data) };
  return withHeroBadgeDefault(removeDescriptionEyebrowFallback(merged, row), markers);
}
function withHeroBadgeDefault(fields, markers) {
  if (markers.layout !== "hero" || fields.eyebrow?.trim()) return fields;
  const label = defaultHeroBadgeLabel(markers.theme);
  return label ? { ...fields, eyebrow: label } : fields;
}
function toggledCampaignSlotsToFields(layout, slots, images, extras) {
  const hero = firstImageUrl(images.hero, images.imageA, images.imageB);
  const imgA = firstImageUrl(images.imageA, images.hero, images.imageB);
  const imgB = firstImageUrl(images.imageB, images.imageA, images.hero);
  const ig = typeof extras.instagramHandle === "string" ? extras.instagramHandle.trim().replace(/^@/, "") : "";
  switch (layout) {
    case "hero":
      return {
        eyebrow: slots.eyebrow,
        title: slots.headline,
        subtitle: slots.subheading,
        cta: slots.cta,
        image: hero,
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showCta: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig)
      };
    case "split":
      return {
        eyebrow: slots.eyebrow,
        title: slots.headline,
        subtitle: slots.body || slots.subheading,
        image: hero,
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig)
      };
    case "type":
      return {
        eyebrow: slots.eyebrow,
        title: slots.headline,
        subtitle: slots.caption || slots.subheading,
        image: hero,
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig)
      };
    case "grid":
      return {
        eyebrow: slots.moodboardEyebrow,
        title: slots.moodboardTitle,
        cta: slots.cta,
        image: hero,
        images: [imgA || hero, imgB || imgA || hero, hero],
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showCta: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig)
      };
    case "promo":
      return {
        eyebrow: slots.eyebrow,
        title: slots.headline,
        subtitle: slots.subheading,
        cta: slots.cta,
        image: hero,
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showCta: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig)
      };
    case "quote":
      return {
        eyebrow: slots.eyebrow,
        title: slots.headline,
        subtitle: slots.subheading,
        image: hero,
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig)
      };
    case "photo":
    case "slots":
    case "treatment":
    case "proof":
    case "checklist":
    case "voucher":
    case "notice":
    case "menu":
      return {
        eyebrow: slots.eyebrow,
        title: slots.headline,
        subtitle: slots.body || slots.subheading || slots.caption,
        cta: slots.cta,
        image: hero,
        images: [imgA || hero, imgB || imgA || hero, hero].filter(Boolean),
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showCta: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig)
      };
    default:
      return { title: slots.headline, subtitle: slots.subheading, image: hero };
  }
}

// src/server/renderToggledDocument.tsx
var import_server = __toESM(require_server_browser(), 1);

// node_modules/clsx/dist/clsx.mjs
function r(e) {
  var t, f, n = "";
  if ("string" == typeof e || "number" == typeof e) n += e;
  else if ("object" == typeof e) if (Array.isArray(e)) {
    var o = e.length;
    for (t = 0; t < o; t++) e[t] && (f = r(e[t])) && (n && (n += " "), n += f);
  } else for (f in e) e[f] && (n && (n += " "), n += f);
  return n;
}
function clsx() {
  for (var e, t, f = 0, n = "", o = arguments.length; f < o; f++) (e = arguments[f]) && (t = r(e)) && (n && (n += " "), n += t);
  return n;
}

// node_modules/tailwind-merge/dist/bundle-mjs.mjs
var CLASS_PART_SEPARATOR = "-";
var createClassGroupUtils = (config) => {
  const classMap = createClassMap(config);
  const {
    conflictingClassGroups,
    conflictingClassGroupModifiers
  } = config;
  const getClassGroupId = (className) => {
    const classParts = className.split(CLASS_PART_SEPARATOR);
    if (classParts[0] === "" && classParts.length !== 1) {
      classParts.shift();
    }
    return getGroupRecursive(classParts, classMap) || getGroupIdForArbitraryProperty(className);
  };
  const getConflictingClassGroupIds = (classGroupId, hasPostfixModifier) => {
    const conflicts = conflictingClassGroups[classGroupId] || [];
    if (hasPostfixModifier && conflictingClassGroupModifiers[classGroupId]) {
      return [...conflicts, ...conflictingClassGroupModifiers[classGroupId]];
    }
    return conflicts;
  };
  return {
    getClassGroupId,
    getConflictingClassGroupIds
  };
};
var getGroupRecursive = (classParts, classPartObject) => {
  if (classParts.length === 0) {
    return classPartObject.classGroupId;
  }
  const currentClassPart = classParts[0];
  const nextClassPartObject = classPartObject.nextPart.get(currentClassPart);
  const classGroupFromNextClassPart = nextClassPartObject ? getGroupRecursive(classParts.slice(1), nextClassPartObject) : void 0;
  if (classGroupFromNextClassPart) {
    return classGroupFromNextClassPart;
  }
  if (classPartObject.validators.length === 0) {
    return void 0;
  }
  const classRest = classParts.join(CLASS_PART_SEPARATOR);
  return classPartObject.validators.find(({
    validator
  }) => validator(classRest))?.classGroupId;
};
var arbitraryPropertyRegex = /^\[(.+)\]$/;
var getGroupIdForArbitraryProperty = (className) => {
  if (arbitraryPropertyRegex.test(className)) {
    const arbitraryPropertyClassName = arbitraryPropertyRegex.exec(className)[1];
    const property = arbitraryPropertyClassName?.substring(0, arbitraryPropertyClassName.indexOf(":"));
    if (property) {
      return "arbitrary.." + property;
    }
  }
};
var createClassMap = (config) => {
  const {
    theme,
    prefix
  } = config;
  const classMap = {
    nextPart: /* @__PURE__ */ new Map(),
    validators: []
  };
  const prefixedClassGroupEntries = getPrefixedClassGroupEntries(Object.entries(config.classGroups), prefix);
  prefixedClassGroupEntries.forEach(([classGroupId, classGroup]) => {
    processClassesRecursively(classGroup, classMap, classGroupId, theme);
  });
  return classMap;
};
var processClassesRecursively = (classGroup, classPartObject, classGroupId, theme) => {
  classGroup.forEach((classDefinition) => {
    if (typeof classDefinition === "string") {
      const classPartObjectToEdit = classDefinition === "" ? classPartObject : getPart(classPartObject, classDefinition);
      classPartObjectToEdit.classGroupId = classGroupId;
      return;
    }
    if (typeof classDefinition === "function") {
      if (isThemeGetter(classDefinition)) {
        processClassesRecursively(classDefinition(theme), classPartObject, classGroupId, theme);
        return;
      }
      classPartObject.validators.push({
        validator: classDefinition,
        classGroupId
      });
      return;
    }
    Object.entries(classDefinition).forEach(([key, classGroup2]) => {
      processClassesRecursively(classGroup2, getPart(classPartObject, key), classGroupId, theme);
    });
  });
};
var getPart = (classPartObject, path) => {
  let currentClassPartObject = classPartObject;
  path.split(CLASS_PART_SEPARATOR).forEach((pathPart) => {
    if (!currentClassPartObject.nextPart.has(pathPart)) {
      currentClassPartObject.nextPart.set(pathPart, {
        nextPart: /* @__PURE__ */ new Map(),
        validators: []
      });
    }
    currentClassPartObject = currentClassPartObject.nextPart.get(pathPart);
  });
  return currentClassPartObject;
};
var isThemeGetter = (func) => func.isThemeGetter;
var getPrefixedClassGroupEntries = (classGroupEntries, prefix) => {
  if (!prefix) {
    return classGroupEntries;
  }
  return classGroupEntries.map(([classGroupId, classGroup]) => {
    const prefixedClassGroup = classGroup.map((classDefinition) => {
      if (typeof classDefinition === "string") {
        return prefix + classDefinition;
      }
      if (typeof classDefinition === "object") {
        return Object.fromEntries(Object.entries(classDefinition).map(([key, value]) => [prefix + key, value]));
      }
      return classDefinition;
    });
    return [classGroupId, prefixedClassGroup];
  });
};
var createLruCache = (maxCacheSize) => {
  if (maxCacheSize < 1) {
    return {
      get: () => void 0,
      set: () => {
      }
    };
  }
  let cacheSize = 0;
  let cache = /* @__PURE__ */ new Map();
  let previousCache = /* @__PURE__ */ new Map();
  const update = (key, value) => {
    cache.set(key, value);
    cacheSize++;
    if (cacheSize > maxCacheSize) {
      cacheSize = 0;
      previousCache = cache;
      cache = /* @__PURE__ */ new Map();
    }
  };
  return {
    get(key) {
      let value = cache.get(key);
      if (value !== void 0) {
        return value;
      }
      if ((value = previousCache.get(key)) !== void 0) {
        update(key, value);
        return value;
      }
    },
    set(key, value) {
      if (cache.has(key)) {
        cache.set(key, value);
      } else {
        update(key, value);
      }
    }
  };
};
var IMPORTANT_MODIFIER = "!";
var createParseClassName = (config) => {
  const {
    separator,
    experimentalParseClassName
  } = config;
  const isSeparatorSingleCharacter = separator.length === 1;
  const firstSeparatorCharacter = separator[0];
  const separatorLength = separator.length;
  const parseClassName = (className) => {
    const modifiers = [];
    let bracketDepth = 0;
    let modifierStart = 0;
    let postfixModifierPosition;
    for (let index = 0; index < className.length; index++) {
      let currentCharacter = className[index];
      if (bracketDepth === 0) {
        if (currentCharacter === firstSeparatorCharacter && (isSeparatorSingleCharacter || className.slice(index, index + separatorLength) === separator)) {
          modifiers.push(className.slice(modifierStart, index));
          modifierStart = index + separatorLength;
          continue;
        }
        if (currentCharacter === "/") {
          postfixModifierPosition = index;
          continue;
        }
      }
      if (currentCharacter === "[") {
        bracketDepth++;
      } else if (currentCharacter === "]") {
        bracketDepth--;
      }
    }
    const baseClassNameWithImportantModifier = modifiers.length === 0 ? className : className.substring(modifierStart);
    const hasImportantModifier = baseClassNameWithImportantModifier.startsWith(IMPORTANT_MODIFIER);
    const baseClassName = hasImportantModifier ? baseClassNameWithImportantModifier.substring(1) : baseClassNameWithImportantModifier;
    const maybePostfixModifierPosition = postfixModifierPosition && postfixModifierPosition > modifierStart ? postfixModifierPosition - modifierStart : void 0;
    return {
      modifiers,
      hasImportantModifier,
      baseClassName,
      maybePostfixModifierPosition
    };
  };
  if (experimentalParseClassName) {
    return (className) => experimentalParseClassName({
      className,
      parseClassName
    });
  }
  return parseClassName;
};
var sortModifiers = (modifiers) => {
  if (modifiers.length <= 1) {
    return modifiers;
  }
  const sortedModifiers = [];
  let unsortedModifiers = [];
  modifiers.forEach((modifier) => {
    const isArbitraryVariant = modifier[0] === "[";
    if (isArbitraryVariant) {
      sortedModifiers.push(...unsortedModifiers.sort(), modifier);
      unsortedModifiers = [];
    } else {
      unsortedModifiers.push(modifier);
    }
  });
  sortedModifiers.push(...unsortedModifiers.sort());
  return sortedModifiers;
};
var createConfigUtils = (config) => ({
  cache: createLruCache(config.cacheSize),
  parseClassName: createParseClassName(config),
  ...createClassGroupUtils(config)
});
var SPLIT_CLASSES_REGEX = /\s+/;
var mergeClassList = (classList, configUtils) => {
  const {
    parseClassName,
    getClassGroupId,
    getConflictingClassGroupIds
  } = configUtils;
  const classGroupsInConflict = [];
  const classNames = classList.trim().split(SPLIT_CLASSES_REGEX);
  let result = "";
  for (let index = classNames.length - 1; index >= 0; index -= 1) {
    const originalClassName = classNames[index];
    const {
      modifiers,
      hasImportantModifier,
      baseClassName,
      maybePostfixModifierPosition
    } = parseClassName(originalClassName);
    let hasPostfixModifier = Boolean(maybePostfixModifierPosition);
    let classGroupId = getClassGroupId(hasPostfixModifier ? baseClassName.substring(0, maybePostfixModifierPosition) : baseClassName);
    if (!classGroupId) {
      if (!hasPostfixModifier) {
        result = originalClassName + (result.length > 0 ? " " + result : result);
        continue;
      }
      classGroupId = getClassGroupId(baseClassName);
      if (!classGroupId) {
        result = originalClassName + (result.length > 0 ? " " + result : result);
        continue;
      }
      hasPostfixModifier = false;
    }
    const variantModifier = sortModifiers(modifiers).join(":");
    const modifierId = hasImportantModifier ? variantModifier + IMPORTANT_MODIFIER : variantModifier;
    const classId = modifierId + classGroupId;
    if (classGroupsInConflict.includes(classId)) {
      continue;
    }
    classGroupsInConflict.push(classId);
    const conflictGroups = getConflictingClassGroupIds(classGroupId, hasPostfixModifier);
    for (let i = 0; i < conflictGroups.length; ++i) {
      const group = conflictGroups[i];
      classGroupsInConflict.push(modifierId + group);
    }
    result = originalClassName + (result.length > 0 ? " " + result : result);
  }
  return result;
};
function twJoin() {
  let index = 0;
  let argument;
  let resolvedValue;
  let string = "";
  while (index < arguments.length) {
    if (argument = arguments[index++]) {
      if (resolvedValue = toValue(argument)) {
        string && (string += " ");
        string += resolvedValue;
      }
    }
  }
  return string;
}
var toValue = (mix) => {
  if (typeof mix === "string") {
    return mix;
  }
  let resolvedValue;
  let string = "";
  for (let k = 0; k < mix.length; k++) {
    if (mix[k]) {
      if (resolvedValue = toValue(mix[k])) {
        string && (string += " ");
        string += resolvedValue;
      }
    }
  }
  return string;
};
function createTailwindMerge(createConfigFirst, ...createConfigRest) {
  let configUtils;
  let cacheGet;
  let cacheSet;
  let functionToCall = initTailwindMerge;
  function initTailwindMerge(classList) {
    const config = createConfigRest.reduce((previousConfig, createConfigCurrent) => createConfigCurrent(previousConfig), createConfigFirst());
    configUtils = createConfigUtils(config);
    cacheGet = configUtils.cache.get;
    cacheSet = configUtils.cache.set;
    functionToCall = tailwindMerge;
    return tailwindMerge(classList);
  }
  function tailwindMerge(classList) {
    const cachedResult = cacheGet(classList);
    if (cachedResult) {
      return cachedResult;
    }
    const result = mergeClassList(classList, configUtils);
    cacheSet(classList, result);
    return result;
  }
  return function callTailwindMerge() {
    return functionToCall(twJoin.apply(null, arguments));
  };
}
var fromTheme = (key) => {
  const themeGetter = (theme) => theme[key] || [];
  themeGetter.isThemeGetter = true;
  return themeGetter;
};
var arbitraryValueRegex = /^\[(?:([a-z-]+):)?(.+)\]$/i;
var fractionRegex = /^\d+\/\d+$/;
var stringLengths = /* @__PURE__ */ new Set(["px", "full", "screen"]);
var tshirtUnitRegex = /^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/;
var lengthUnitRegex = /\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^0$/;
var colorFunctionRegex = /^(rgba?|hsla?|hwb|(ok)?(lab|lch))\(.+\)$/;
var shadowRegex = /^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/;
var imageRegex = /^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/;
var isLength = (value) => isNumber(value) || stringLengths.has(value) || fractionRegex.test(value);
var isArbitraryLength = (value) => getIsArbitraryValue(value, "length", isLengthOnly);
var isNumber = (value) => Boolean(value) && !Number.isNaN(Number(value));
var isArbitraryNumber = (value) => getIsArbitraryValue(value, "number", isNumber);
var isInteger = (value) => Boolean(value) && Number.isInteger(Number(value));
var isPercent = (value) => value.endsWith("%") && isNumber(value.slice(0, -1));
var isArbitraryValue = (value) => arbitraryValueRegex.test(value);
var isTshirtSize = (value) => tshirtUnitRegex.test(value);
var sizeLabels = /* @__PURE__ */ new Set(["length", "size", "percentage"]);
var isArbitrarySize = (value) => getIsArbitraryValue(value, sizeLabels, isNever);
var isArbitraryPosition = (value) => getIsArbitraryValue(value, "position", isNever);
var imageLabels = /* @__PURE__ */ new Set(["image", "url"]);
var isArbitraryImage = (value) => getIsArbitraryValue(value, imageLabels, isImage);
var isArbitraryShadow = (value) => getIsArbitraryValue(value, "", isShadow);
var isAny = () => true;
var getIsArbitraryValue = (value, label, testValue) => {
  const result = arbitraryValueRegex.exec(value);
  if (result) {
    if (result[1]) {
      return typeof label === "string" ? result[1] === label : label.has(result[1]);
    }
    return testValue(result[2]);
  }
  return false;
};
var isLengthOnly = (value) => (
  // `colorFunctionRegex` check is necessary because color functions can have percentages in them which which would be incorrectly classified as lengths.
  // For example, `hsl(0 0% 0%)` would be classified as a length without this check.
  // I could also use lookbehind assertion in `lengthUnitRegex` but that isn't supported widely enough.
  lengthUnitRegex.test(value) && !colorFunctionRegex.test(value)
);
var isNever = () => false;
var isShadow = (value) => shadowRegex.test(value);
var isImage = (value) => imageRegex.test(value);
var getDefaultConfig = () => {
  const colors = fromTheme("colors");
  const spacing = fromTheme("spacing");
  const blur = fromTheme("blur");
  const brightness = fromTheme("brightness");
  const borderColor = fromTheme("borderColor");
  const borderRadius = fromTheme("borderRadius");
  const borderSpacing = fromTheme("borderSpacing");
  const borderWidth = fromTheme("borderWidth");
  const contrast2 = fromTheme("contrast");
  const grayscale = fromTheme("grayscale");
  const hueRotate = fromTheme("hueRotate");
  const invert = fromTheme("invert");
  const gap = fromTheme("gap");
  const gradientColorStops = fromTheme("gradientColorStops");
  const gradientColorStopPositions = fromTheme("gradientColorStopPositions");
  const inset = fromTheme("inset");
  const margin = fromTheme("margin");
  const opacity = fromTheme("opacity");
  const padding = fromTheme("padding");
  const saturate = fromTheme("saturate");
  const scale = fromTheme("scale");
  const sepia = fromTheme("sepia");
  const skew = fromTheme("skew");
  const space = fromTheme("space");
  const translate = fromTheme("translate");
  const getOverscroll = () => ["auto", "contain", "none"];
  const getOverflow = () => ["auto", "hidden", "clip", "visible", "scroll"];
  const getSpacingWithAutoAndArbitrary = () => ["auto", isArbitraryValue, spacing];
  const getSpacingWithArbitrary = () => [isArbitraryValue, spacing];
  const getLengthWithEmptyAndArbitrary = () => ["", isLength, isArbitraryLength];
  const getNumberWithAutoAndArbitrary = () => ["auto", isNumber, isArbitraryValue];
  const getPositions = () => ["bottom", "center", "left", "left-bottom", "left-top", "right", "right-bottom", "right-top", "top"];
  const getLineStyles = () => ["solid", "dashed", "dotted", "double", "none"];
  const getBlendModes = () => ["normal", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"];
  const getAlign = () => ["start", "end", "center", "between", "around", "evenly", "stretch"];
  const getZeroAndEmpty = () => ["", "0", isArbitraryValue];
  const getBreaks = () => ["auto", "avoid", "all", "avoid-page", "page", "left", "right", "column"];
  const getNumberAndArbitrary = () => [isNumber, isArbitraryValue];
  return {
    cacheSize: 500,
    separator: ":",
    theme: {
      colors: [isAny],
      spacing: [isLength, isArbitraryLength],
      blur: ["none", "", isTshirtSize, isArbitraryValue],
      brightness: getNumberAndArbitrary(),
      borderColor: [colors],
      borderRadius: ["none", "", "full", isTshirtSize, isArbitraryValue],
      borderSpacing: getSpacingWithArbitrary(),
      borderWidth: getLengthWithEmptyAndArbitrary(),
      contrast: getNumberAndArbitrary(),
      grayscale: getZeroAndEmpty(),
      hueRotate: getNumberAndArbitrary(),
      invert: getZeroAndEmpty(),
      gap: getSpacingWithArbitrary(),
      gradientColorStops: [colors],
      gradientColorStopPositions: [isPercent, isArbitraryLength],
      inset: getSpacingWithAutoAndArbitrary(),
      margin: getSpacingWithAutoAndArbitrary(),
      opacity: getNumberAndArbitrary(),
      padding: getSpacingWithArbitrary(),
      saturate: getNumberAndArbitrary(),
      scale: getNumberAndArbitrary(),
      sepia: getZeroAndEmpty(),
      skew: getNumberAndArbitrary(),
      space: getSpacingWithArbitrary(),
      translate: getSpacingWithArbitrary()
    },
    classGroups: {
      // Layout
      /**
       * Aspect Ratio
       * @see https://tailwindcss.com/docs/aspect-ratio
       */
      aspect: [{
        aspect: ["auto", "square", "video", isArbitraryValue]
      }],
      /**
       * Container
       * @see https://tailwindcss.com/docs/container
       */
      container: ["container"],
      /**
       * Columns
       * @see https://tailwindcss.com/docs/columns
       */
      columns: [{
        columns: [isTshirtSize]
      }],
      /**
       * Break After
       * @see https://tailwindcss.com/docs/break-after
       */
      "break-after": [{
        "break-after": getBreaks()
      }],
      /**
       * Break Before
       * @see https://tailwindcss.com/docs/break-before
       */
      "break-before": [{
        "break-before": getBreaks()
      }],
      /**
       * Break Inside
       * @see https://tailwindcss.com/docs/break-inside
       */
      "break-inside": [{
        "break-inside": ["auto", "avoid", "avoid-page", "avoid-column"]
      }],
      /**
       * Box Decoration Break
       * @see https://tailwindcss.com/docs/box-decoration-break
       */
      "box-decoration": [{
        "box-decoration": ["slice", "clone"]
      }],
      /**
       * Box Sizing
       * @see https://tailwindcss.com/docs/box-sizing
       */
      box: [{
        box: ["border", "content"]
      }],
      /**
       * Display
       * @see https://tailwindcss.com/docs/display
       */
      display: ["block", "inline-block", "inline", "flex", "inline-flex", "table", "inline-table", "table-caption", "table-cell", "table-column", "table-column-group", "table-footer-group", "table-header-group", "table-row-group", "table-row", "flow-root", "grid", "inline-grid", "contents", "list-item", "hidden"],
      /**
       * Floats
       * @see https://tailwindcss.com/docs/float
       */
      float: [{
        float: ["right", "left", "none", "start", "end"]
      }],
      /**
       * Clear
       * @see https://tailwindcss.com/docs/clear
       */
      clear: [{
        clear: ["left", "right", "both", "none", "start", "end"]
      }],
      /**
       * Isolation
       * @see https://tailwindcss.com/docs/isolation
       */
      isolation: ["isolate", "isolation-auto"],
      /**
       * Object Fit
       * @see https://tailwindcss.com/docs/object-fit
       */
      "object-fit": [{
        object: ["contain", "cover", "fill", "none", "scale-down"]
      }],
      /**
       * Object Position
       * @see https://tailwindcss.com/docs/object-position
       */
      "object-position": [{
        object: [...getPositions(), isArbitraryValue]
      }],
      /**
       * Overflow
       * @see https://tailwindcss.com/docs/overflow
       */
      overflow: [{
        overflow: getOverflow()
      }],
      /**
       * Overflow X
       * @see https://tailwindcss.com/docs/overflow
       */
      "overflow-x": [{
        "overflow-x": getOverflow()
      }],
      /**
       * Overflow Y
       * @see https://tailwindcss.com/docs/overflow
       */
      "overflow-y": [{
        "overflow-y": getOverflow()
      }],
      /**
       * Overscroll Behavior
       * @see https://tailwindcss.com/docs/overscroll-behavior
       */
      overscroll: [{
        overscroll: getOverscroll()
      }],
      /**
       * Overscroll Behavior X
       * @see https://tailwindcss.com/docs/overscroll-behavior
       */
      "overscroll-x": [{
        "overscroll-x": getOverscroll()
      }],
      /**
       * Overscroll Behavior Y
       * @see https://tailwindcss.com/docs/overscroll-behavior
       */
      "overscroll-y": [{
        "overscroll-y": getOverscroll()
      }],
      /**
       * Position
       * @see https://tailwindcss.com/docs/position
       */
      position: ["static", "fixed", "absolute", "relative", "sticky"],
      /**
       * Top / Right / Bottom / Left
       * @see https://tailwindcss.com/docs/top-right-bottom-left
       */
      inset: [{
        inset: [inset]
      }],
      /**
       * Right / Left
       * @see https://tailwindcss.com/docs/top-right-bottom-left
       */
      "inset-x": [{
        "inset-x": [inset]
      }],
      /**
       * Top / Bottom
       * @see https://tailwindcss.com/docs/top-right-bottom-left
       */
      "inset-y": [{
        "inset-y": [inset]
      }],
      /**
       * Start
       * @see https://tailwindcss.com/docs/top-right-bottom-left
       */
      start: [{
        start: [inset]
      }],
      /**
       * End
       * @see https://tailwindcss.com/docs/top-right-bottom-left
       */
      end: [{
        end: [inset]
      }],
      /**
       * Top
       * @see https://tailwindcss.com/docs/top-right-bottom-left
       */
      top: [{
        top: [inset]
      }],
      /**
       * Right
       * @see https://tailwindcss.com/docs/top-right-bottom-left
       */
      right: [{
        right: [inset]
      }],
      /**
       * Bottom
       * @see https://tailwindcss.com/docs/top-right-bottom-left
       */
      bottom: [{
        bottom: [inset]
      }],
      /**
       * Left
       * @see https://tailwindcss.com/docs/top-right-bottom-left
       */
      left: [{
        left: [inset]
      }],
      /**
       * Visibility
       * @see https://tailwindcss.com/docs/visibility
       */
      visibility: ["visible", "invisible", "collapse"],
      /**
       * Z-Index
       * @see https://tailwindcss.com/docs/z-index
       */
      z: [{
        z: ["auto", isInteger, isArbitraryValue]
      }],
      // Flexbox and Grid
      /**
       * Flex Basis
       * @see https://tailwindcss.com/docs/flex-basis
       */
      basis: [{
        basis: getSpacingWithAutoAndArbitrary()
      }],
      /**
       * Flex Direction
       * @see https://tailwindcss.com/docs/flex-direction
       */
      "flex-direction": [{
        flex: ["row", "row-reverse", "col", "col-reverse"]
      }],
      /**
       * Flex Wrap
       * @see https://tailwindcss.com/docs/flex-wrap
       */
      "flex-wrap": [{
        flex: ["wrap", "wrap-reverse", "nowrap"]
      }],
      /**
       * Flex
       * @see https://tailwindcss.com/docs/flex
       */
      flex: [{
        flex: ["1", "auto", "initial", "none", isArbitraryValue]
      }],
      /**
       * Flex Grow
       * @see https://tailwindcss.com/docs/flex-grow
       */
      grow: [{
        grow: getZeroAndEmpty()
      }],
      /**
       * Flex Shrink
       * @see https://tailwindcss.com/docs/flex-shrink
       */
      shrink: [{
        shrink: getZeroAndEmpty()
      }],
      /**
       * Order
       * @see https://tailwindcss.com/docs/order
       */
      order: [{
        order: ["first", "last", "none", isInteger, isArbitraryValue]
      }],
      /**
       * Grid Template Columns
       * @see https://tailwindcss.com/docs/grid-template-columns
       */
      "grid-cols": [{
        "grid-cols": [isAny]
      }],
      /**
       * Grid Column Start / End
       * @see https://tailwindcss.com/docs/grid-column
       */
      "col-start-end": [{
        col: ["auto", {
          span: ["full", isInteger, isArbitraryValue]
        }, isArbitraryValue]
      }],
      /**
       * Grid Column Start
       * @see https://tailwindcss.com/docs/grid-column
       */
      "col-start": [{
        "col-start": getNumberWithAutoAndArbitrary()
      }],
      /**
       * Grid Column End
       * @see https://tailwindcss.com/docs/grid-column
       */
      "col-end": [{
        "col-end": getNumberWithAutoAndArbitrary()
      }],
      /**
       * Grid Template Rows
       * @see https://tailwindcss.com/docs/grid-template-rows
       */
      "grid-rows": [{
        "grid-rows": [isAny]
      }],
      /**
       * Grid Row Start / End
       * @see https://tailwindcss.com/docs/grid-row
       */
      "row-start-end": [{
        row: ["auto", {
          span: [isInteger, isArbitraryValue]
        }, isArbitraryValue]
      }],
      /**
       * Grid Row Start
       * @see https://tailwindcss.com/docs/grid-row
       */
      "row-start": [{
        "row-start": getNumberWithAutoAndArbitrary()
      }],
      /**
       * Grid Row End
       * @see https://tailwindcss.com/docs/grid-row
       */
      "row-end": [{
        "row-end": getNumberWithAutoAndArbitrary()
      }],
      /**
       * Grid Auto Flow
       * @see https://tailwindcss.com/docs/grid-auto-flow
       */
      "grid-flow": [{
        "grid-flow": ["row", "col", "dense", "row-dense", "col-dense"]
      }],
      /**
       * Grid Auto Columns
       * @see https://tailwindcss.com/docs/grid-auto-columns
       */
      "auto-cols": [{
        "auto-cols": ["auto", "min", "max", "fr", isArbitraryValue]
      }],
      /**
       * Grid Auto Rows
       * @see https://tailwindcss.com/docs/grid-auto-rows
       */
      "auto-rows": [{
        "auto-rows": ["auto", "min", "max", "fr", isArbitraryValue]
      }],
      /**
       * Gap
       * @see https://tailwindcss.com/docs/gap
       */
      gap: [{
        gap: [gap]
      }],
      /**
       * Gap X
       * @see https://tailwindcss.com/docs/gap
       */
      "gap-x": [{
        "gap-x": [gap]
      }],
      /**
       * Gap Y
       * @see https://tailwindcss.com/docs/gap
       */
      "gap-y": [{
        "gap-y": [gap]
      }],
      /**
       * Justify Content
       * @see https://tailwindcss.com/docs/justify-content
       */
      "justify-content": [{
        justify: ["normal", ...getAlign()]
      }],
      /**
       * Justify Items
       * @see https://tailwindcss.com/docs/justify-items
       */
      "justify-items": [{
        "justify-items": ["start", "end", "center", "stretch"]
      }],
      /**
       * Justify Self
       * @see https://tailwindcss.com/docs/justify-self
       */
      "justify-self": [{
        "justify-self": ["auto", "start", "end", "center", "stretch"]
      }],
      /**
       * Align Content
       * @see https://tailwindcss.com/docs/align-content
       */
      "align-content": [{
        content: ["normal", ...getAlign(), "baseline"]
      }],
      /**
       * Align Items
       * @see https://tailwindcss.com/docs/align-items
       */
      "align-items": [{
        items: ["start", "end", "center", "baseline", "stretch"]
      }],
      /**
       * Align Self
       * @see https://tailwindcss.com/docs/align-self
       */
      "align-self": [{
        self: ["auto", "start", "end", "center", "stretch", "baseline"]
      }],
      /**
       * Place Content
       * @see https://tailwindcss.com/docs/place-content
       */
      "place-content": [{
        "place-content": [...getAlign(), "baseline"]
      }],
      /**
       * Place Items
       * @see https://tailwindcss.com/docs/place-items
       */
      "place-items": [{
        "place-items": ["start", "end", "center", "baseline", "stretch"]
      }],
      /**
       * Place Self
       * @see https://tailwindcss.com/docs/place-self
       */
      "place-self": [{
        "place-self": ["auto", "start", "end", "center", "stretch"]
      }],
      // Spacing
      /**
       * Padding
       * @see https://tailwindcss.com/docs/padding
       */
      p: [{
        p: [padding]
      }],
      /**
       * Padding X
       * @see https://tailwindcss.com/docs/padding
       */
      px: [{
        px: [padding]
      }],
      /**
       * Padding Y
       * @see https://tailwindcss.com/docs/padding
       */
      py: [{
        py: [padding]
      }],
      /**
       * Padding Start
       * @see https://tailwindcss.com/docs/padding
       */
      ps: [{
        ps: [padding]
      }],
      /**
       * Padding End
       * @see https://tailwindcss.com/docs/padding
       */
      pe: [{
        pe: [padding]
      }],
      /**
       * Padding Top
       * @see https://tailwindcss.com/docs/padding
       */
      pt: [{
        pt: [padding]
      }],
      /**
       * Padding Right
       * @see https://tailwindcss.com/docs/padding
       */
      pr: [{
        pr: [padding]
      }],
      /**
       * Padding Bottom
       * @see https://tailwindcss.com/docs/padding
       */
      pb: [{
        pb: [padding]
      }],
      /**
       * Padding Left
       * @see https://tailwindcss.com/docs/padding
       */
      pl: [{
        pl: [padding]
      }],
      /**
       * Margin
       * @see https://tailwindcss.com/docs/margin
       */
      m: [{
        m: [margin]
      }],
      /**
       * Margin X
       * @see https://tailwindcss.com/docs/margin
       */
      mx: [{
        mx: [margin]
      }],
      /**
       * Margin Y
       * @see https://tailwindcss.com/docs/margin
       */
      my: [{
        my: [margin]
      }],
      /**
       * Margin Start
       * @see https://tailwindcss.com/docs/margin
       */
      ms: [{
        ms: [margin]
      }],
      /**
       * Margin End
       * @see https://tailwindcss.com/docs/margin
       */
      me: [{
        me: [margin]
      }],
      /**
       * Margin Top
       * @see https://tailwindcss.com/docs/margin
       */
      mt: [{
        mt: [margin]
      }],
      /**
       * Margin Right
       * @see https://tailwindcss.com/docs/margin
       */
      mr: [{
        mr: [margin]
      }],
      /**
       * Margin Bottom
       * @see https://tailwindcss.com/docs/margin
       */
      mb: [{
        mb: [margin]
      }],
      /**
       * Margin Left
       * @see https://tailwindcss.com/docs/margin
       */
      ml: [{
        ml: [margin]
      }],
      /**
       * Space Between X
       * @see https://tailwindcss.com/docs/space
       */
      "space-x": [{
        "space-x": [space]
      }],
      /**
       * Space Between X Reverse
       * @see https://tailwindcss.com/docs/space
       */
      "space-x-reverse": ["space-x-reverse"],
      /**
       * Space Between Y
       * @see https://tailwindcss.com/docs/space
       */
      "space-y": [{
        "space-y": [space]
      }],
      /**
       * Space Between Y Reverse
       * @see https://tailwindcss.com/docs/space
       */
      "space-y-reverse": ["space-y-reverse"],
      // Sizing
      /**
       * Width
       * @see https://tailwindcss.com/docs/width
       */
      w: [{
        w: ["auto", "min", "max", "fit", "svw", "lvw", "dvw", isArbitraryValue, spacing]
      }],
      /**
       * Min-Width
       * @see https://tailwindcss.com/docs/min-width
       */
      "min-w": [{
        "min-w": [isArbitraryValue, spacing, "min", "max", "fit"]
      }],
      /**
       * Max-Width
       * @see https://tailwindcss.com/docs/max-width
       */
      "max-w": [{
        "max-w": [isArbitraryValue, spacing, "none", "full", "min", "max", "fit", "prose", {
          screen: [isTshirtSize]
        }, isTshirtSize]
      }],
      /**
       * Height
       * @see https://tailwindcss.com/docs/height
       */
      h: [{
        h: [isArbitraryValue, spacing, "auto", "min", "max", "fit", "svh", "lvh", "dvh"]
      }],
      /**
       * Min-Height
       * @see https://tailwindcss.com/docs/min-height
       */
      "min-h": [{
        "min-h": [isArbitraryValue, spacing, "min", "max", "fit", "svh", "lvh", "dvh"]
      }],
      /**
       * Max-Height
       * @see https://tailwindcss.com/docs/max-height
       */
      "max-h": [{
        "max-h": [isArbitraryValue, spacing, "min", "max", "fit", "svh", "lvh", "dvh"]
      }],
      /**
       * Size
       * @see https://tailwindcss.com/docs/size
       */
      size: [{
        size: [isArbitraryValue, spacing, "auto", "min", "max", "fit"]
      }],
      // Typography
      /**
       * Font Size
       * @see https://tailwindcss.com/docs/font-size
       */
      "font-size": [{
        text: ["base", isTshirtSize, isArbitraryLength]
      }],
      /**
       * Font Smoothing
       * @see https://tailwindcss.com/docs/font-smoothing
       */
      "font-smoothing": ["antialiased", "subpixel-antialiased"],
      /**
       * Font Style
       * @see https://tailwindcss.com/docs/font-style
       */
      "font-style": ["italic", "not-italic"],
      /**
       * Font Weight
       * @see https://tailwindcss.com/docs/font-weight
       */
      "font-weight": [{
        font: ["thin", "extralight", "light", "normal", "medium", "semibold", "bold", "extrabold", "black", isArbitraryNumber]
      }],
      /**
       * Font Family
       * @see https://tailwindcss.com/docs/font-family
       */
      "font-family": [{
        font: [isAny]
      }],
      /**
       * Font Variant Numeric
       * @see https://tailwindcss.com/docs/font-variant-numeric
       */
      "fvn-normal": ["normal-nums"],
      /**
       * Font Variant Numeric
       * @see https://tailwindcss.com/docs/font-variant-numeric
       */
      "fvn-ordinal": ["ordinal"],
      /**
       * Font Variant Numeric
       * @see https://tailwindcss.com/docs/font-variant-numeric
       */
      "fvn-slashed-zero": ["slashed-zero"],
      /**
       * Font Variant Numeric
       * @see https://tailwindcss.com/docs/font-variant-numeric
       */
      "fvn-figure": ["lining-nums", "oldstyle-nums"],
      /**
       * Font Variant Numeric
       * @see https://tailwindcss.com/docs/font-variant-numeric
       */
      "fvn-spacing": ["proportional-nums", "tabular-nums"],
      /**
       * Font Variant Numeric
       * @see https://tailwindcss.com/docs/font-variant-numeric
       */
      "fvn-fraction": ["diagonal-fractions", "stacked-fractions"],
      /**
       * Letter Spacing
       * @see https://tailwindcss.com/docs/letter-spacing
       */
      tracking: [{
        tracking: ["tighter", "tight", "normal", "wide", "wider", "widest", isArbitraryValue]
      }],
      /**
       * Line Clamp
       * @see https://tailwindcss.com/docs/line-clamp
       */
      "line-clamp": [{
        "line-clamp": ["none", isNumber, isArbitraryNumber]
      }],
      /**
       * Line Height
       * @see https://tailwindcss.com/docs/line-height
       */
      leading: [{
        leading: ["none", "tight", "snug", "normal", "relaxed", "loose", isLength, isArbitraryValue]
      }],
      /**
       * List Style Image
       * @see https://tailwindcss.com/docs/list-style-image
       */
      "list-image": [{
        "list-image": ["none", isArbitraryValue]
      }],
      /**
       * List Style Type
       * @see https://tailwindcss.com/docs/list-style-type
       */
      "list-style-type": [{
        list: ["none", "disc", "decimal", isArbitraryValue]
      }],
      /**
       * List Style Position
       * @see https://tailwindcss.com/docs/list-style-position
       */
      "list-style-position": [{
        list: ["inside", "outside"]
      }],
      /**
       * Placeholder Color
       * @deprecated since Tailwind CSS v3.0.0
       * @see https://tailwindcss.com/docs/placeholder-color
       */
      "placeholder-color": [{
        placeholder: [colors]
      }],
      /**
       * Placeholder Opacity
       * @see https://tailwindcss.com/docs/placeholder-opacity
       */
      "placeholder-opacity": [{
        "placeholder-opacity": [opacity]
      }],
      /**
       * Text Alignment
       * @see https://tailwindcss.com/docs/text-align
       */
      "text-alignment": [{
        text: ["left", "center", "right", "justify", "start", "end"]
      }],
      /**
       * Text Color
       * @see https://tailwindcss.com/docs/text-color
       */
      "text-color": [{
        text: [colors]
      }],
      /**
       * Text Opacity
       * @see https://tailwindcss.com/docs/text-opacity
       */
      "text-opacity": [{
        "text-opacity": [opacity]
      }],
      /**
       * Text Decoration
       * @see https://tailwindcss.com/docs/text-decoration
       */
      "text-decoration": ["underline", "overline", "line-through", "no-underline"],
      /**
       * Text Decoration Style
       * @see https://tailwindcss.com/docs/text-decoration-style
       */
      "text-decoration-style": [{
        decoration: [...getLineStyles(), "wavy"]
      }],
      /**
       * Text Decoration Thickness
       * @see https://tailwindcss.com/docs/text-decoration-thickness
       */
      "text-decoration-thickness": [{
        decoration: ["auto", "from-font", isLength, isArbitraryLength]
      }],
      /**
       * Text Underline Offset
       * @see https://tailwindcss.com/docs/text-underline-offset
       */
      "underline-offset": [{
        "underline-offset": ["auto", isLength, isArbitraryValue]
      }],
      /**
       * Text Decoration Color
       * @see https://tailwindcss.com/docs/text-decoration-color
       */
      "text-decoration-color": [{
        decoration: [colors]
      }],
      /**
       * Text Transform
       * @see https://tailwindcss.com/docs/text-transform
       */
      "text-transform": ["uppercase", "lowercase", "capitalize", "normal-case"],
      /**
       * Text Overflow
       * @see https://tailwindcss.com/docs/text-overflow
       */
      "text-overflow": ["truncate", "text-ellipsis", "text-clip"],
      /**
       * Text Wrap
       * @see https://tailwindcss.com/docs/text-wrap
       */
      "text-wrap": [{
        text: ["wrap", "nowrap", "balance", "pretty"]
      }],
      /**
       * Text Indent
       * @see https://tailwindcss.com/docs/text-indent
       */
      indent: [{
        indent: getSpacingWithArbitrary()
      }],
      /**
       * Vertical Alignment
       * @see https://tailwindcss.com/docs/vertical-align
       */
      "vertical-align": [{
        align: ["baseline", "top", "middle", "bottom", "text-top", "text-bottom", "sub", "super", isArbitraryValue]
      }],
      /**
       * Whitespace
       * @see https://tailwindcss.com/docs/whitespace
       */
      whitespace: [{
        whitespace: ["normal", "nowrap", "pre", "pre-line", "pre-wrap", "break-spaces"]
      }],
      /**
       * Word Break
       * @see https://tailwindcss.com/docs/word-break
       */
      break: [{
        break: ["normal", "words", "all", "keep"]
      }],
      /**
       * Hyphens
       * @see https://tailwindcss.com/docs/hyphens
       */
      hyphens: [{
        hyphens: ["none", "manual", "auto"]
      }],
      /**
       * Content
       * @see https://tailwindcss.com/docs/content
       */
      content: [{
        content: ["none", isArbitraryValue]
      }],
      // Backgrounds
      /**
       * Background Attachment
       * @see https://tailwindcss.com/docs/background-attachment
       */
      "bg-attachment": [{
        bg: ["fixed", "local", "scroll"]
      }],
      /**
       * Background Clip
       * @see https://tailwindcss.com/docs/background-clip
       */
      "bg-clip": [{
        "bg-clip": ["border", "padding", "content", "text"]
      }],
      /**
       * Background Opacity
       * @deprecated since Tailwind CSS v3.0.0
       * @see https://tailwindcss.com/docs/background-opacity
       */
      "bg-opacity": [{
        "bg-opacity": [opacity]
      }],
      /**
       * Background Origin
       * @see https://tailwindcss.com/docs/background-origin
       */
      "bg-origin": [{
        "bg-origin": ["border", "padding", "content"]
      }],
      /**
       * Background Position
       * @see https://tailwindcss.com/docs/background-position
       */
      "bg-position": [{
        bg: [...getPositions(), isArbitraryPosition]
      }],
      /**
       * Background Repeat
       * @see https://tailwindcss.com/docs/background-repeat
       */
      "bg-repeat": [{
        bg: ["no-repeat", {
          repeat: ["", "x", "y", "round", "space"]
        }]
      }],
      /**
       * Background Size
       * @see https://tailwindcss.com/docs/background-size
       */
      "bg-size": [{
        bg: ["auto", "cover", "contain", isArbitrarySize]
      }],
      /**
       * Background Image
       * @see https://tailwindcss.com/docs/background-image
       */
      "bg-image": [{
        bg: ["none", {
          "gradient-to": ["t", "tr", "r", "br", "b", "bl", "l", "tl"]
        }, isArbitraryImage]
      }],
      /**
       * Background Color
       * @see https://tailwindcss.com/docs/background-color
       */
      "bg-color": [{
        bg: [colors]
      }],
      /**
       * Gradient Color Stops From Position
       * @see https://tailwindcss.com/docs/gradient-color-stops
       */
      "gradient-from-pos": [{
        from: [gradientColorStopPositions]
      }],
      /**
       * Gradient Color Stops Via Position
       * @see https://tailwindcss.com/docs/gradient-color-stops
       */
      "gradient-via-pos": [{
        via: [gradientColorStopPositions]
      }],
      /**
       * Gradient Color Stops To Position
       * @see https://tailwindcss.com/docs/gradient-color-stops
       */
      "gradient-to-pos": [{
        to: [gradientColorStopPositions]
      }],
      /**
       * Gradient Color Stops From
       * @see https://tailwindcss.com/docs/gradient-color-stops
       */
      "gradient-from": [{
        from: [gradientColorStops]
      }],
      /**
       * Gradient Color Stops Via
       * @see https://tailwindcss.com/docs/gradient-color-stops
       */
      "gradient-via": [{
        via: [gradientColorStops]
      }],
      /**
       * Gradient Color Stops To
       * @see https://tailwindcss.com/docs/gradient-color-stops
       */
      "gradient-to": [{
        to: [gradientColorStops]
      }],
      // Borders
      /**
       * Border Radius
       * @see https://tailwindcss.com/docs/border-radius
       */
      rounded: [{
        rounded: [borderRadius]
      }],
      /**
       * Border Radius Start
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-s": [{
        "rounded-s": [borderRadius]
      }],
      /**
       * Border Radius End
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-e": [{
        "rounded-e": [borderRadius]
      }],
      /**
       * Border Radius Top
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-t": [{
        "rounded-t": [borderRadius]
      }],
      /**
       * Border Radius Right
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-r": [{
        "rounded-r": [borderRadius]
      }],
      /**
       * Border Radius Bottom
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-b": [{
        "rounded-b": [borderRadius]
      }],
      /**
       * Border Radius Left
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-l": [{
        "rounded-l": [borderRadius]
      }],
      /**
       * Border Radius Start Start
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-ss": [{
        "rounded-ss": [borderRadius]
      }],
      /**
       * Border Radius Start End
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-se": [{
        "rounded-se": [borderRadius]
      }],
      /**
       * Border Radius End End
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-ee": [{
        "rounded-ee": [borderRadius]
      }],
      /**
       * Border Radius End Start
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-es": [{
        "rounded-es": [borderRadius]
      }],
      /**
       * Border Radius Top Left
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-tl": [{
        "rounded-tl": [borderRadius]
      }],
      /**
       * Border Radius Top Right
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-tr": [{
        "rounded-tr": [borderRadius]
      }],
      /**
       * Border Radius Bottom Right
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-br": [{
        "rounded-br": [borderRadius]
      }],
      /**
       * Border Radius Bottom Left
       * @see https://tailwindcss.com/docs/border-radius
       */
      "rounded-bl": [{
        "rounded-bl": [borderRadius]
      }],
      /**
       * Border Width
       * @see https://tailwindcss.com/docs/border-width
       */
      "border-w": [{
        border: [borderWidth]
      }],
      /**
       * Border Width X
       * @see https://tailwindcss.com/docs/border-width
       */
      "border-w-x": [{
        "border-x": [borderWidth]
      }],
      /**
       * Border Width Y
       * @see https://tailwindcss.com/docs/border-width
       */
      "border-w-y": [{
        "border-y": [borderWidth]
      }],
      /**
       * Border Width Start
       * @see https://tailwindcss.com/docs/border-width
       */
      "border-w-s": [{
        "border-s": [borderWidth]
      }],
      /**
       * Border Width End
       * @see https://tailwindcss.com/docs/border-width
       */
      "border-w-e": [{
        "border-e": [borderWidth]
      }],
      /**
       * Border Width Top
       * @see https://tailwindcss.com/docs/border-width
       */
      "border-w-t": [{
        "border-t": [borderWidth]
      }],
      /**
       * Border Width Right
       * @see https://tailwindcss.com/docs/border-width
       */
      "border-w-r": [{
        "border-r": [borderWidth]
      }],
      /**
       * Border Width Bottom
       * @see https://tailwindcss.com/docs/border-width
       */
      "border-w-b": [{
        "border-b": [borderWidth]
      }],
      /**
       * Border Width Left
       * @see https://tailwindcss.com/docs/border-width
       */
      "border-w-l": [{
        "border-l": [borderWidth]
      }],
      /**
       * Border Opacity
       * @see https://tailwindcss.com/docs/border-opacity
       */
      "border-opacity": [{
        "border-opacity": [opacity]
      }],
      /**
       * Border Style
       * @see https://tailwindcss.com/docs/border-style
       */
      "border-style": [{
        border: [...getLineStyles(), "hidden"]
      }],
      /**
       * Divide Width X
       * @see https://tailwindcss.com/docs/divide-width
       */
      "divide-x": [{
        "divide-x": [borderWidth]
      }],
      /**
       * Divide Width X Reverse
       * @see https://tailwindcss.com/docs/divide-width
       */
      "divide-x-reverse": ["divide-x-reverse"],
      /**
       * Divide Width Y
       * @see https://tailwindcss.com/docs/divide-width
       */
      "divide-y": [{
        "divide-y": [borderWidth]
      }],
      /**
       * Divide Width Y Reverse
       * @see https://tailwindcss.com/docs/divide-width
       */
      "divide-y-reverse": ["divide-y-reverse"],
      /**
       * Divide Opacity
       * @see https://tailwindcss.com/docs/divide-opacity
       */
      "divide-opacity": [{
        "divide-opacity": [opacity]
      }],
      /**
       * Divide Style
       * @see https://tailwindcss.com/docs/divide-style
       */
      "divide-style": [{
        divide: getLineStyles()
      }],
      /**
       * Border Color
       * @see https://tailwindcss.com/docs/border-color
       */
      "border-color": [{
        border: [borderColor]
      }],
      /**
       * Border Color X
       * @see https://tailwindcss.com/docs/border-color
       */
      "border-color-x": [{
        "border-x": [borderColor]
      }],
      /**
       * Border Color Y
       * @see https://tailwindcss.com/docs/border-color
       */
      "border-color-y": [{
        "border-y": [borderColor]
      }],
      /**
       * Border Color S
       * @see https://tailwindcss.com/docs/border-color
       */
      "border-color-s": [{
        "border-s": [borderColor]
      }],
      /**
       * Border Color E
       * @see https://tailwindcss.com/docs/border-color
       */
      "border-color-e": [{
        "border-e": [borderColor]
      }],
      /**
       * Border Color Top
       * @see https://tailwindcss.com/docs/border-color
       */
      "border-color-t": [{
        "border-t": [borderColor]
      }],
      /**
       * Border Color Right
       * @see https://tailwindcss.com/docs/border-color
       */
      "border-color-r": [{
        "border-r": [borderColor]
      }],
      /**
       * Border Color Bottom
       * @see https://tailwindcss.com/docs/border-color
       */
      "border-color-b": [{
        "border-b": [borderColor]
      }],
      /**
       * Border Color Left
       * @see https://tailwindcss.com/docs/border-color
       */
      "border-color-l": [{
        "border-l": [borderColor]
      }],
      /**
       * Divide Color
       * @see https://tailwindcss.com/docs/divide-color
       */
      "divide-color": [{
        divide: [borderColor]
      }],
      /**
       * Outline Style
       * @see https://tailwindcss.com/docs/outline-style
       */
      "outline-style": [{
        outline: ["", ...getLineStyles()]
      }],
      /**
       * Outline Offset
       * @see https://tailwindcss.com/docs/outline-offset
       */
      "outline-offset": [{
        "outline-offset": [isLength, isArbitraryValue]
      }],
      /**
       * Outline Width
       * @see https://tailwindcss.com/docs/outline-width
       */
      "outline-w": [{
        outline: [isLength, isArbitraryLength]
      }],
      /**
       * Outline Color
       * @see https://tailwindcss.com/docs/outline-color
       */
      "outline-color": [{
        outline: [colors]
      }],
      /**
       * Ring Width
       * @see https://tailwindcss.com/docs/ring-width
       */
      "ring-w": [{
        ring: getLengthWithEmptyAndArbitrary()
      }],
      /**
       * Ring Width Inset
       * @see https://tailwindcss.com/docs/ring-width
       */
      "ring-w-inset": ["ring-inset"],
      /**
       * Ring Color
       * @see https://tailwindcss.com/docs/ring-color
       */
      "ring-color": [{
        ring: [colors]
      }],
      /**
       * Ring Opacity
       * @see https://tailwindcss.com/docs/ring-opacity
       */
      "ring-opacity": [{
        "ring-opacity": [opacity]
      }],
      /**
       * Ring Offset Width
       * @see https://tailwindcss.com/docs/ring-offset-width
       */
      "ring-offset-w": [{
        "ring-offset": [isLength, isArbitraryLength]
      }],
      /**
       * Ring Offset Color
       * @see https://tailwindcss.com/docs/ring-offset-color
       */
      "ring-offset-color": [{
        "ring-offset": [colors]
      }],
      // Effects
      /**
       * Box Shadow
       * @see https://tailwindcss.com/docs/box-shadow
       */
      shadow: [{
        shadow: ["", "inner", "none", isTshirtSize, isArbitraryShadow]
      }],
      /**
       * Box Shadow Color
       * @see https://tailwindcss.com/docs/box-shadow-color
       */
      "shadow-color": [{
        shadow: [isAny]
      }],
      /**
       * Opacity
       * @see https://tailwindcss.com/docs/opacity
       */
      opacity: [{
        opacity: [opacity]
      }],
      /**
       * Mix Blend Mode
       * @see https://tailwindcss.com/docs/mix-blend-mode
       */
      "mix-blend": [{
        "mix-blend": [...getBlendModes(), "plus-lighter", "plus-darker"]
      }],
      /**
       * Background Blend Mode
       * @see https://tailwindcss.com/docs/background-blend-mode
       */
      "bg-blend": [{
        "bg-blend": getBlendModes()
      }],
      // Filters
      /**
       * Filter
       * @deprecated since Tailwind CSS v3.0.0
       * @see https://tailwindcss.com/docs/filter
       */
      filter: [{
        filter: ["", "none"]
      }],
      /**
       * Blur
       * @see https://tailwindcss.com/docs/blur
       */
      blur: [{
        blur: [blur]
      }],
      /**
       * Brightness
       * @see https://tailwindcss.com/docs/brightness
       */
      brightness: [{
        brightness: [brightness]
      }],
      /**
       * Contrast
       * @see https://tailwindcss.com/docs/contrast
       */
      contrast: [{
        contrast: [contrast2]
      }],
      /**
       * Drop Shadow
       * @see https://tailwindcss.com/docs/drop-shadow
       */
      "drop-shadow": [{
        "drop-shadow": ["", "none", isTshirtSize, isArbitraryValue]
      }],
      /**
       * Grayscale
       * @see https://tailwindcss.com/docs/grayscale
       */
      grayscale: [{
        grayscale: [grayscale]
      }],
      /**
       * Hue Rotate
       * @see https://tailwindcss.com/docs/hue-rotate
       */
      "hue-rotate": [{
        "hue-rotate": [hueRotate]
      }],
      /**
       * Invert
       * @see https://tailwindcss.com/docs/invert
       */
      invert: [{
        invert: [invert]
      }],
      /**
       * Saturate
       * @see https://tailwindcss.com/docs/saturate
       */
      saturate: [{
        saturate: [saturate]
      }],
      /**
       * Sepia
       * @see https://tailwindcss.com/docs/sepia
       */
      sepia: [{
        sepia: [sepia]
      }],
      /**
       * Backdrop Filter
       * @deprecated since Tailwind CSS v3.0.0
       * @see https://tailwindcss.com/docs/backdrop-filter
       */
      "backdrop-filter": [{
        "backdrop-filter": ["", "none"]
      }],
      /**
       * Backdrop Blur
       * @see https://tailwindcss.com/docs/backdrop-blur
       */
      "backdrop-blur": [{
        "backdrop-blur": [blur]
      }],
      /**
       * Backdrop Brightness
       * @see https://tailwindcss.com/docs/backdrop-brightness
       */
      "backdrop-brightness": [{
        "backdrop-brightness": [brightness]
      }],
      /**
       * Backdrop Contrast
       * @see https://tailwindcss.com/docs/backdrop-contrast
       */
      "backdrop-contrast": [{
        "backdrop-contrast": [contrast2]
      }],
      /**
       * Backdrop Grayscale
       * @see https://tailwindcss.com/docs/backdrop-grayscale
       */
      "backdrop-grayscale": [{
        "backdrop-grayscale": [grayscale]
      }],
      /**
       * Backdrop Hue Rotate
       * @see https://tailwindcss.com/docs/backdrop-hue-rotate
       */
      "backdrop-hue-rotate": [{
        "backdrop-hue-rotate": [hueRotate]
      }],
      /**
       * Backdrop Invert
       * @see https://tailwindcss.com/docs/backdrop-invert
       */
      "backdrop-invert": [{
        "backdrop-invert": [invert]
      }],
      /**
       * Backdrop Opacity
       * @see https://tailwindcss.com/docs/backdrop-opacity
       */
      "backdrop-opacity": [{
        "backdrop-opacity": [opacity]
      }],
      /**
       * Backdrop Saturate
       * @see https://tailwindcss.com/docs/backdrop-saturate
       */
      "backdrop-saturate": [{
        "backdrop-saturate": [saturate]
      }],
      /**
       * Backdrop Sepia
       * @see https://tailwindcss.com/docs/backdrop-sepia
       */
      "backdrop-sepia": [{
        "backdrop-sepia": [sepia]
      }],
      // Tables
      /**
       * Border Collapse
       * @see https://tailwindcss.com/docs/border-collapse
       */
      "border-collapse": [{
        border: ["collapse", "separate"]
      }],
      /**
       * Border Spacing
       * @see https://tailwindcss.com/docs/border-spacing
       */
      "border-spacing": [{
        "border-spacing": [borderSpacing]
      }],
      /**
       * Border Spacing X
       * @see https://tailwindcss.com/docs/border-spacing
       */
      "border-spacing-x": [{
        "border-spacing-x": [borderSpacing]
      }],
      /**
       * Border Spacing Y
       * @see https://tailwindcss.com/docs/border-spacing
       */
      "border-spacing-y": [{
        "border-spacing-y": [borderSpacing]
      }],
      /**
       * Table Layout
       * @see https://tailwindcss.com/docs/table-layout
       */
      "table-layout": [{
        table: ["auto", "fixed"]
      }],
      /**
       * Caption Side
       * @see https://tailwindcss.com/docs/caption-side
       */
      caption: [{
        caption: ["top", "bottom"]
      }],
      // Transitions and Animation
      /**
       * Tranisition Property
       * @see https://tailwindcss.com/docs/transition-property
       */
      transition: [{
        transition: ["none", "all", "", "colors", "opacity", "shadow", "transform", isArbitraryValue]
      }],
      /**
       * Transition Duration
       * @see https://tailwindcss.com/docs/transition-duration
       */
      duration: [{
        duration: getNumberAndArbitrary()
      }],
      /**
       * Transition Timing Function
       * @see https://tailwindcss.com/docs/transition-timing-function
       */
      ease: [{
        ease: ["linear", "in", "out", "in-out", isArbitraryValue]
      }],
      /**
       * Transition Delay
       * @see https://tailwindcss.com/docs/transition-delay
       */
      delay: [{
        delay: getNumberAndArbitrary()
      }],
      /**
       * Animation
       * @see https://tailwindcss.com/docs/animation
       */
      animate: [{
        animate: ["none", "spin", "ping", "pulse", "bounce", isArbitraryValue]
      }],
      // Transforms
      /**
       * Transform
       * @see https://tailwindcss.com/docs/transform
       */
      transform: [{
        transform: ["", "gpu", "none"]
      }],
      /**
       * Scale
       * @see https://tailwindcss.com/docs/scale
       */
      scale: [{
        scale: [scale]
      }],
      /**
       * Scale X
       * @see https://tailwindcss.com/docs/scale
       */
      "scale-x": [{
        "scale-x": [scale]
      }],
      /**
       * Scale Y
       * @see https://tailwindcss.com/docs/scale
       */
      "scale-y": [{
        "scale-y": [scale]
      }],
      /**
       * Rotate
       * @see https://tailwindcss.com/docs/rotate
       */
      rotate: [{
        rotate: [isInteger, isArbitraryValue]
      }],
      /**
       * Translate X
       * @see https://tailwindcss.com/docs/translate
       */
      "translate-x": [{
        "translate-x": [translate]
      }],
      /**
       * Translate Y
       * @see https://tailwindcss.com/docs/translate
       */
      "translate-y": [{
        "translate-y": [translate]
      }],
      /**
       * Skew X
       * @see https://tailwindcss.com/docs/skew
       */
      "skew-x": [{
        "skew-x": [skew]
      }],
      /**
       * Skew Y
       * @see https://tailwindcss.com/docs/skew
       */
      "skew-y": [{
        "skew-y": [skew]
      }],
      /**
       * Transform Origin
       * @see https://tailwindcss.com/docs/transform-origin
       */
      "transform-origin": [{
        origin: ["center", "top", "top-right", "right", "bottom-right", "bottom", "bottom-left", "left", "top-left", isArbitraryValue]
      }],
      // Interactivity
      /**
       * Accent Color
       * @see https://tailwindcss.com/docs/accent-color
       */
      accent: [{
        accent: ["auto", colors]
      }],
      /**
       * Appearance
       * @see https://tailwindcss.com/docs/appearance
       */
      appearance: [{
        appearance: ["none", "auto"]
      }],
      /**
       * Cursor
       * @see https://tailwindcss.com/docs/cursor
       */
      cursor: [{
        cursor: ["auto", "default", "pointer", "wait", "text", "move", "help", "not-allowed", "none", "context-menu", "progress", "cell", "crosshair", "vertical-text", "alias", "copy", "no-drop", "grab", "grabbing", "all-scroll", "col-resize", "row-resize", "n-resize", "e-resize", "s-resize", "w-resize", "ne-resize", "nw-resize", "se-resize", "sw-resize", "ew-resize", "ns-resize", "nesw-resize", "nwse-resize", "zoom-in", "zoom-out", isArbitraryValue]
      }],
      /**
       * Caret Color
       * @see https://tailwindcss.com/docs/just-in-time-mode#caret-color-utilities
       */
      "caret-color": [{
        caret: [colors]
      }],
      /**
       * Pointer Events
       * @see https://tailwindcss.com/docs/pointer-events
       */
      "pointer-events": [{
        "pointer-events": ["none", "auto"]
      }],
      /**
       * Resize
       * @see https://tailwindcss.com/docs/resize
       */
      resize: [{
        resize: ["none", "y", "x", ""]
      }],
      /**
       * Scroll Behavior
       * @see https://tailwindcss.com/docs/scroll-behavior
       */
      "scroll-behavior": [{
        scroll: ["auto", "smooth"]
      }],
      /**
       * Scroll Margin
       * @see https://tailwindcss.com/docs/scroll-margin
       */
      "scroll-m": [{
        "scroll-m": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Margin X
       * @see https://tailwindcss.com/docs/scroll-margin
       */
      "scroll-mx": [{
        "scroll-mx": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Margin Y
       * @see https://tailwindcss.com/docs/scroll-margin
       */
      "scroll-my": [{
        "scroll-my": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Margin Start
       * @see https://tailwindcss.com/docs/scroll-margin
       */
      "scroll-ms": [{
        "scroll-ms": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Margin End
       * @see https://tailwindcss.com/docs/scroll-margin
       */
      "scroll-me": [{
        "scroll-me": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Margin Top
       * @see https://tailwindcss.com/docs/scroll-margin
       */
      "scroll-mt": [{
        "scroll-mt": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Margin Right
       * @see https://tailwindcss.com/docs/scroll-margin
       */
      "scroll-mr": [{
        "scroll-mr": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Margin Bottom
       * @see https://tailwindcss.com/docs/scroll-margin
       */
      "scroll-mb": [{
        "scroll-mb": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Margin Left
       * @see https://tailwindcss.com/docs/scroll-margin
       */
      "scroll-ml": [{
        "scroll-ml": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Padding
       * @see https://tailwindcss.com/docs/scroll-padding
       */
      "scroll-p": [{
        "scroll-p": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Padding X
       * @see https://tailwindcss.com/docs/scroll-padding
       */
      "scroll-px": [{
        "scroll-px": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Padding Y
       * @see https://tailwindcss.com/docs/scroll-padding
       */
      "scroll-py": [{
        "scroll-py": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Padding Start
       * @see https://tailwindcss.com/docs/scroll-padding
       */
      "scroll-ps": [{
        "scroll-ps": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Padding End
       * @see https://tailwindcss.com/docs/scroll-padding
       */
      "scroll-pe": [{
        "scroll-pe": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Padding Top
       * @see https://tailwindcss.com/docs/scroll-padding
       */
      "scroll-pt": [{
        "scroll-pt": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Padding Right
       * @see https://tailwindcss.com/docs/scroll-padding
       */
      "scroll-pr": [{
        "scroll-pr": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Padding Bottom
       * @see https://tailwindcss.com/docs/scroll-padding
       */
      "scroll-pb": [{
        "scroll-pb": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Padding Left
       * @see https://tailwindcss.com/docs/scroll-padding
       */
      "scroll-pl": [{
        "scroll-pl": getSpacingWithArbitrary()
      }],
      /**
       * Scroll Snap Align
       * @see https://tailwindcss.com/docs/scroll-snap-align
       */
      "snap-align": [{
        snap: ["start", "end", "center", "align-none"]
      }],
      /**
       * Scroll Snap Stop
       * @see https://tailwindcss.com/docs/scroll-snap-stop
       */
      "snap-stop": [{
        snap: ["normal", "always"]
      }],
      /**
       * Scroll Snap Type
       * @see https://tailwindcss.com/docs/scroll-snap-type
       */
      "snap-type": [{
        snap: ["none", "x", "y", "both"]
      }],
      /**
       * Scroll Snap Type Strictness
       * @see https://tailwindcss.com/docs/scroll-snap-type
       */
      "snap-strictness": [{
        snap: ["mandatory", "proximity"]
      }],
      /**
       * Touch Action
       * @see https://tailwindcss.com/docs/touch-action
       */
      touch: [{
        touch: ["auto", "none", "manipulation"]
      }],
      /**
       * Touch Action X
       * @see https://tailwindcss.com/docs/touch-action
       */
      "touch-x": [{
        "touch-pan": ["x", "left", "right"]
      }],
      /**
       * Touch Action Y
       * @see https://tailwindcss.com/docs/touch-action
       */
      "touch-y": [{
        "touch-pan": ["y", "up", "down"]
      }],
      /**
       * Touch Action Pinch Zoom
       * @see https://tailwindcss.com/docs/touch-action
       */
      "touch-pz": ["touch-pinch-zoom"],
      /**
       * User Select
       * @see https://tailwindcss.com/docs/user-select
       */
      select: [{
        select: ["none", "text", "all", "auto"]
      }],
      /**
       * Will Change
       * @see https://tailwindcss.com/docs/will-change
       */
      "will-change": [{
        "will-change": ["auto", "scroll", "contents", "transform", isArbitraryValue]
      }],
      // SVG
      /**
       * Fill
       * @see https://tailwindcss.com/docs/fill
       */
      fill: [{
        fill: [colors, "none"]
      }],
      /**
       * Stroke Width
       * @see https://tailwindcss.com/docs/stroke-width
       */
      "stroke-w": [{
        stroke: [isLength, isArbitraryLength, isArbitraryNumber]
      }],
      /**
       * Stroke
       * @see https://tailwindcss.com/docs/stroke
       */
      stroke: [{
        stroke: [colors, "none"]
      }],
      // Accessibility
      /**
       * Screen Readers
       * @see https://tailwindcss.com/docs/screen-readers
       */
      sr: ["sr-only", "not-sr-only"],
      /**
       * Forced Color Adjust
       * @see https://tailwindcss.com/docs/forced-color-adjust
       */
      "forced-color-adjust": [{
        "forced-color-adjust": ["auto", "none"]
      }]
    },
    conflictingClassGroups: {
      overflow: ["overflow-x", "overflow-y"],
      overscroll: ["overscroll-x", "overscroll-y"],
      inset: ["inset-x", "inset-y", "start", "end", "top", "right", "bottom", "left"],
      "inset-x": ["right", "left"],
      "inset-y": ["top", "bottom"],
      flex: ["basis", "grow", "shrink"],
      gap: ["gap-x", "gap-y"],
      p: ["px", "py", "ps", "pe", "pt", "pr", "pb", "pl"],
      px: ["pr", "pl"],
      py: ["pt", "pb"],
      m: ["mx", "my", "ms", "me", "mt", "mr", "mb", "ml"],
      mx: ["mr", "ml"],
      my: ["mt", "mb"],
      size: ["w", "h"],
      "font-size": ["leading"],
      "fvn-normal": ["fvn-ordinal", "fvn-slashed-zero", "fvn-figure", "fvn-spacing", "fvn-fraction"],
      "fvn-ordinal": ["fvn-normal"],
      "fvn-slashed-zero": ["fvn-normal"],
      "fvn-figure": ["fvn-normal"],
      "fvn-spacing": ["fvn-normal"],
      "fvn-fraction": ["fvn-normal"],
      "line-clamp": ["display", "overflow"],
      rounded: ["rounded-s", "rounded-e", "rounded-t", "rounded-r", "rounded-b", "rounded-l", "rounded-ss", "rounded-se", "rounded-ee", "rounded-es", "rounded-tl", "rounded-tr", "rounded-br", "rounded-bl"],
      "rounded-s": ["rounded-ss", "rounded-es"],
      "rounded-e": ["rounded-se", "rounded-ee"],
      "rounded-t": ["rounded-tl", "rounded-tr"],
      "rounded-r": ["rounded-tr", "rounded-br"],
      "rounded-b": ["rounded-br", "rounded-bl"],
      "rounded-l": ["rounded-tl", "rounded-bl"],
      "border-spacing": ["border-spacing-x", "border-spacing-y"],
      "border-w": ["border-w-s", "border-w-e", "border-w-t", "border-w-r", "border-w-b", "border-w-l"],
      "border-w-x": ["border-w-r", "border-w-l"],
      "border-w-y": ["border-w-t", "border-w-b"],
      "border-color": ["border-color-s", "border-color-e", "border-color-t", "border-color-r", "border-color-b", "border-color-l"],
      "border-color-x": ["border-color-r", "border-color-l"],
      "border-color-y": ["border-color-t", "border-color-b"],
      "scroll-m": ["scroll-mx", "scroll-my", "scroll-ms", "scroll-me", "scroll-mt", "scroll-mr", "scroll-mb", "scroll-ml"],
      "scroll-mx": ["scroll-mr", "scroll-ml"],
      "scroll-my": ["scroll-mt", "scroll-mb"],
      "scroll-p": ["scroll-px", "scroll-py", "scroll-ps", "scroll-pe", "scroll-pt", "scroll-pr", "scroll-pb", "scroll-pl"],
      "scroll-px": ["scroll-pr", "scroll-pl"],
      "scroll-py": ["scroll-pt", "scroll-pb"],
      touch: ["touch-x", "touch-y", "touch-pz"],
      "touch-x": ["touch"],
      "touch-y": ["touch"],
      "touch-pz": ["touch"]
    },
    conflictingClassGroupModifiers: {
      "font-size": ["leading"]
    }
  };
};
var twMerge = /* @__PURE__ */ createTailwindMerge(getDefaultConfig);

// src/lib/utils.ts
function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// src/components/templates/templateTypography.ts
function labelClass(theme, className) {
  const treatment = {
    "tracked-caps": "uppercase tracking-[0.2em]",
    "small-caps": "normal-case tracking-[0.08em] [font-variant-caps:small-caps]",
    "sentence-sans": "normal-case tracking-normal"
  }[theme.labelCategory ?? "tracked-caps"];
  return cn(treatment, className);
}
function headlineLeadingClass(scale, fallback = "large") {
  const resolved = scale ?? fallback;
  return resolved === "small" || resolved === "medium" ? "leading-[0.9]" : "leading-[0.86]";
}

// src/components/templates/EditorialSplit.tsx
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function hexToRgb(hex) {
  const clean = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}
function luminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}
function contrastRatio(foreground, background) {
  const fg = luminance(foreground);
  const bg = luminance(background);
  if (fg === null || bg === null) return 21;
  const lighter = Math.max(fg, bg);
  const darker = Math.min(fg, bg);
  return (lighter + 0.05) / (darker + 0.05);
}
function bestTextColor(background) {
  return contrastRatio("#0A0A0A", background) >= contrastRatio("#FFFFFF", background) ? "#0A0A0A" : "#FFFFFF";
}
function readableMutedColor(mutedText, background, fallbackText) {
  if (contrastRatio(mutedText, background) >= 3) return mutedText;
  if (contrastRatio(fallbackText, background) >= 3) return fallbackText;
  return bestTextColor(background);
}
function headingClass(theme) {
  const scale = theme.headingScale ?? "large";
  const weight = theme.headingWeight ?? "medium";
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[72px]",
    medium: "text-[90px]",
    large: "text-[112px]",
    oversized: "text-[130px]"
  }[scale];
  const weightClass = {
    light: "font-light",
    regular: "font-normal",
    medium: "font-medium",
    bold: "font-bold",
    black: "font-black"
  }[weight];
  const spacingClass = {
    tight: "tracking-[-0.02em]",
    normal: "tracking-normal",
    wide: "tracking-[0.08em]"
  }[spacing];
  const caseClass = {
    sentence: "",
    uppercase: "uppercase",
    lowercase: "lowercase"
  }[theme.textCase ?? "sentence"];
  return cn(headlineLeadingClass(scale), scaleClass, weightClass, spacingClass, caseClass, theme.tailwindOverrides?.headingClass);
}
function EditorialSplit({ theme, image, title, subtitle, eyebrow }) {
  const topLabel = eyebrow?.trim() ? eyebrow : void 0;
  const mutedColor = readableMutedColor(theme.mutedText, theme.surface, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "grid h-full min-h-0 w-full flex-1 grid-cols-[55fr_45fr] overflow-hidden", style: { background: theme.background, color: theme.text }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "relative h-full overflow-hidden", style: { background: theme.surface }, children: image ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", { "data-field": "hero", src: image, alt: "", className: "h-full w-full object-cover" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-full", style: { background: theme.surface } }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "div",
      {
        className: "flex h-full min-h-0 flex-col justify-end p-[64px]",
        style: { background: theme.surface },
        children: [
          topLabel ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "div",
            {
              "data-field": "eyebrow",
              className: labelClass(theme, "mb-4 text-[26px] font-normal"),
              style: { color: mutedColor },
              children: topLabel
            }
          ) : null,
          title ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "h2",
            {
              "data-field": "headline",
              className: cn(
                headingClass(theme)
              ),
              style: { color: theme.text },
              children: title.split("\n").map((line, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "block", children: line }, i))
            }
          ) : null,
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { "data-field": "cta", style: { display: "none" }, "aria-hidden": true }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { "data-field": "subheading", style: { display: "none" }, "aria-hidden": true })
        ]
      }
    )
  ] });
}

// src/components/templates/HeroCampaign.tsx
var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
function hexToRgb2(hex) {
  const clean = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}
function luminance2(hex) {
  const rgb = hexToRgb2(hex);
  if (!rgb) return null;
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}
function contrastRatio2(foreground, background) {
  const fg = luminance2(foreground);
  const bg = luminance2(background);
  if (fg === null || bg === null) return 21;
  const lighter = Math.max(fg, bg);
  const darker = Math.min(fg, bg);
  return (lighter + 0.05) / (darker + 0.05);
}
function bestTextColor2(background) {
  return contrastRatio2("#0A0A0A", background) >= contrastRatio2("#FFFFFF", background) ? "#0A0A0A" : "#FFFFFF";
}
function readableMutedColor2(mutatedText, background, fallbackText) {
  if (contrastRatio2(mutatedText, background) >= 3) return mutatedText;
  if (contrastRatio2(fallbackText, background) >= 3) return fallbackText;
  return bestTextColor2(background);
}
function headingClass2(theme) {
  const scale = theme.headingScale ?? "large";
  const weight = theme.headingWeight ?? "medium";
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[72px]",
    medium: "text-[90px]",
    large: "text-[112px]",
    oversized: "text-[130px]"
  }[scale];
  const weightClass = {
    light: "font-light",
    regular: "font-normal",
    medium: "font-medium",
    bold: "font-bold",
    black: "font-black"
  }[weight];
  const spacingClass = {
    tight: "tracking-[-0.02em]",
    normal: "tracking-normal",
    wide: "tracking-[0.08em]"
  }[spacing];
  const caseClass = {
    sentence: "",
    uppercase: "uppercase",
    lowercase: "lowercase"
  }[theme.textCase ?? "sentence"];
  return cn(headlineLeadingClass(scale), scaleClass, weightClass, spacingClass, caseClass, theme.tailwindOverrides?.headingClass);
}
function imageFrameStyle(theme) {
  const frame = theme.imageFrameStyle ?? "soft-card";
  const unframed = frame === "none" || frame === "full-bleed";
  const radius = unframed ? "0px" : frame === "thin-border" || frame === "editorial-crop" ? "12px" : theme.radiusInner;
  return {
    background: theme.surface,
    borderColor: unframed ? "transparent" : theme.border,
    borderRadius: radius,
    borderWidth: unframed ? 0 : 1,
    borderStyle: "solid"
  };
}
function imageClass(theme) {
  return theme.imageCropStyle === "framed" ? "h-full w-full object-contain" : "h-full w-full object-cover";
}
function HeroCampaign({ theme, image, title, subtitle, eyebrow }) {
  const label = eyebrow?.trim() || subtitle?.trim();
  const mutedColor = readableMutedColor2(theme.mutedText, theme.background, theme.text);
  const alignCenter = theme.textAlign === "center" || theme.textPlacement === "center";
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden", style: { background: theme.background, color: theme.text }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex h-full min-h-0 flex-col gap-[34px] p-[64px]", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "div",
      {
        className: "relative h-[58%] min-h-0 shrink-0 overflow-hidden",
        "data-brand-image-frame": theme.imageFrameStyle ?? void 0,
        "data-brand-image-crop": theme.imageCropStyle ?? void 0,
        style: imageFrameStyle(theme),
        children: image ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("img", { "data-field": "hero", src: image, alt: "", className: imageClass(theme) }) : null
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: cn("shrink-0", alignCenter ? "max-w-[820px] text-center" : "max-w-[78%] text-left"), children: [
      label ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "div",
        {
          "data-field": "eyebrow",
          className: labelClass(theme, "mb-[18px] text-[24px] font-medium"),
          style: { color: mutedColor },
          children: label
        }
      ) : null,
      title ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "h1",
        {
          "data-field": "headline",
          className: headingClass2(theme),
          style: { color: theme.text },
          children: title.split("\n").map((line, i) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "block", children: line }, i))
        }
      ) : null,
      subtitle && eyebrow ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { "data-field": "subheading", className: "mt-[18px] max-w-[720px] text-[28px] leading-tight", style: { color: mutedColor }, children: subtitle }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { "data-field": "cta", style: { display: "none" }, "aria-hidden": true })
    ] })
  ] }) });
}

// src/components/templates/MoodboardGrid.tsx
var import_jsx_runtime3 = __toESM(require_jsx_runtime(), 1);
function hexToRgb3(hex) {
  const clean = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}
function luminance3(hex) {
  const rgb = hexToRgb3(hex);
  if (!rgb) return null;
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}
function contrastRatio3(foreground, background) {
  const fg = luminance3(foreground);
  const bg = luminance3(background);
  if (fg === null || bg === null) return 21;
  const lighter = Math.max(fg, bg);
  const darker = Math.min(fg, bg);
  return (lighter + 0.05) / (darker + 0.05);
}
function bestTextColor3(background) {
  return contrastRatio3("#0A0A0A", background) >= contrastRatio3("#FFFFFF", background) ? "#0A0A0A" : "#FFFFFF";
}
function readableMutedColor3(mutedText, background, fallbackText) {
  if (contrastRatio3(mutedText, background) >= 3) return mutedText;
  if (contrastRatio3(fallbackText, background) >= 3) return fallbackText;
  return bestTextColor3(background);
}
function headingClass3(theme) {
  const scale = theme.headingScale ?? "medium";
  const weight = theme.headingWeight ?? "medium";
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[38px]",
    medium: "text-[48px]",
    large: "text-[58px]",
    oversized: "text-[68px]"
  }[scale];
  const weightClass = {
    light: "font-light",
    regular: "font-normal",
    medium: "font-medium",
    bold: "font-bold",
    black: "font-black"
  }[weight];
  const spacingClass = {
    tight: "tracking-[-0.02em]",
    normal: "tracking-normal",
    wide: "tracking-[0.08em]"
  }[spacing];
  const caseClass = {
    sentence: "",
    uppercase: "uppercase",
    lowercase: "lowercase"
  }[theme.textCase ?? "sentence"];
  return cn(headlineLeadingClass(scale), scaleClass, weightClass, spacingClass, caseClass, theme.tailwindOverrides?.headingClass);
}
function fourImages(images, fallback) {
  const src = images?.filter(Boolean) ?? [];
  const out = [];
  for (let i = 0; i < 4; i++) {
    out.push(src[i] ?? src[src.length - 1] ?? fallback);
  }
  return out;
}
function MoodboardGrid({ theme, images, title, image, eyebrow }) {
  const fallback = image ?? "";
  const cells = fourImages(images, fallback);
  const mutedColor = readableMutedColor3(theme.mutedText, theme.surface, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    "div",
    {
      className: "grid h-full min-h-0 w-full flex-1 grid-cols-2 grid-rows-2 gap-[24px] p-[24px]",
      style: { background: theme.background, color: theme.text },
      children: [
        cells.slice(0, 3).map((src, i) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "div",
          {
            className: "h-full w-full overflow-hidden border",
            style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner },
            children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "img",
              {
                "data-field": i === 0 ? "hero" : void 0,
                src,
                alt: "",
                className: "h-full w-full object-cover"
              }
            )
          },
          `${src}-${i}`
        )),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "div",
          {
            className: "flex flex-col items-start justify-end border p-[32px]",
            style: {
              background: theme.surface,
              borderColor: theme.border,
              borderRadius: theme.radiusInner
            },
            children: [
              eyebrow ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "div",
                {
                  "data-field": "moodboardEyebrow",
                  className: labelClass(theme, "mb-[18px] text-[22px] font-medium"),
                  style: { color: mutedColor },
                  children: eyebrow
                }
              ) : null,
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "div",
                {
                  "data-field": "moodboardTitle",
                  className: headingClass3(theme),
                  style: { color: theme.text },
                  children: title ?? "Moodboard Grid"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-field": "cta", style: { display: "none" }, "aria-hidden": true })
            ]
          }
        )
      ]
    }
  );
}

// src/components/templates/PromoCard.tsx
var import_jsx_runtime4 = __toESM(require_jsx_runtime(), 1);
function hexToRgb4(hex) {
  const clean = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}
function luminance4(hex) {
  const rgb = hexToRgb4(hex);
  if (!rgb) return null;
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}
function contrastRatio4(foreground, background) {
  const fg = luminance4(foreground);
  const bg = luminance4(background);
  if (fg === null || bg === null) return 21;
  const lighter = Math.max(fg, bg);
  const darker = Math.min(fg, bg);
  return (lighter + 0.05) / (darker + 0.05);
}
function bestTextColor4(background) {
  return contrastRatio4("#0A0A0A", background) >= contrastRatio4("#FFFFFF", background) ? "#0A0A0A" : "#FFFFFF";
}
function readableMutedColor4(mutedText, background, fallbackText) {
  if (contrastRatio4(mutedText, background) >= 3) return mutedText;
  if (contrastRatio4(fallbackText, background) >= 3) return fallbackText;
  return bestTextColor4(background);
}
function headingClass4(theme) {
  const scale = theme.headingScale ?? "large";
  const weight = theme.headingWeight ?? "medium";
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[72px]",
    medium: "text-[96px]",
    large: "text-[118px]",
    oversized: "text-[138px]"
  }[scale];
  const weightClass = {
    light: "font-light",
    regular: "font-normal",
    medium: "font-medium",
    bold: "font-bold",
    black: "font-black"
  }[weight];
  const spacingClass = {
    tight: "tracking-[-0.02em]",
    normal: "tracking-normal",
    wide: "tracking-[0.08em]"
  }[spacing];
  const caseClass = {
    sentence: "",
    uppercase: "uppercase",
    lowercase: "lowercase"
  }[theme.textCase ?? "sentence"];
  return cn(headlineLeadingClass(scale), scaleClass, weightClass, spacingClass, caseClass, theme.tailwindOverrides?.headingClass);
}
function imageFrameStyle2(theme) {
  const frame = theme.imageFrameStyle ?? "soft-card";
  const unframed = frame === "none" || frame === "full-bleed";
  const radius = unframed ? "0px" : frame === "thin-border" || frame === "editorial-crop" ? "12px" : theme.radiusInner;
  return {
    background: theme.surface,
    borderColor: unframed ? "transparent" : theme.border,
    borderRadius: radius,
    borderWidth: unframed ? 0 : 1,
    borderStyle: "solid"
  };
}
function imageClass2(theme) {
  return theme.imageCropStyle === "framed" ? "h-full w-full object-contain" : "h-full w-full object-cover";
}
function ctaClass(theme) {
  const ctaStyle = theme.ctaStyle ?? "pill";
  if (ctaStyle === "text-link") return "inline-flex w-fit border-b pb-[6px] text-[24px] font-medium";
  if (ctaStyle === "label") return "inline-flex w-fit text-[20px] font-medium uppercase tracking-[0.22em]";
  return cn(
    "inline-flex items-center px-[40px] py-[22px] text-[18px] uppercase tracking-[0.18em]",
    ctaStyle === "button" ? "rounded-[10px]" : theme.ctaRadiusClass || "rounded-full"
  );
}
function ctaInlineStyle(theme) {
  const ctaStyle = theme.ctaStyle ?? "pill";
  if (ctaStyle === "text-link") {
    return { borderColor: theme.accent, color: theme.text };
  }
  if (ctaStyle === "label") {
    return { color: theme.accent };
  }
  return {
    background: theme.ctaBackground,
    color: theme.ctaText,
    border: ctaStyle === "button" ? `2px solid ${theme.ctaBackground}` : void 0
  };
}
function PromoCard({ theme, image, title, subtitle, eyebrow, cta, meta }) {
  const showCta = Boolean(cta && theme.cta?.enabled !== false);
  const mutedOnBackground = readableMutedColor4(theme.mutedText, theme.background, theme.text);
  const mutedOnSurface = readableMutedColor4(theme.mutedText, theme.surface, theme.text);
  const alignCenter = theme.textAlign === "center" || theme.textPlacement === "center";
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
    "div",
    {
      className: "relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden",
      style: { background: theme.background, color: theme.text },
      children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex h-full min-h-0 flex-col gap-[34px] p-[64px]", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex shrink-0 items-center justify-between gap-4", children: [
          eyebrow ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "div",
            {
              "data-field": "eyebrow",
              className: labelClass(theme, "text-[24px] font-medium"),
              style: { color: mutedOnBackground },
              children: eyebrow
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", {}),
          meta ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "div",
            {
              className: labelClass(theme, "border px-[22px] py-[10px] text-[20px]"),
              style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner, color: mutedOnSurface },
              children: meta
            }
          ) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "div",
          {
            className: "relative h-[46%] min-h-0 shrink-0 overflow-hidden",
            "data-brand-image-frame": theme.imageFrameStyle ?? void 0,
            "data-brand-image-crop": theme.imageCropStyle ?? void 0,
            style: imageFrameStyle2(theme),
            children: image ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("img", { "data-field": "hero", src: image, alt: "", className: imageClass2(theme) }) : null
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
          "div",
          {
            className: cn("flex min-h-0 flex-1 flex-col justify-center", alignCenter ? "items-center text-center" : "items-start text-left"),
            children: [
              title ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                "div",
                {
                  "data-field": "headline",
                  className: headingClass4(theme),
                  style: { color: theme.text },
                  children: title.split("\n").map((line, i) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { children: line }, i))
                }
              ) : null,
              subtitle ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                "div",
                {
                  "data-field": "subheading",
                  className: "mt-[24px] max-w-[620px] text-[32px] leading-tight",
                  style: { color: mutedOnBackground },
                  children: subtitle
                }
              ) : null
            ]
          }
        ),
        showCta ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: cn("shrink-0", alignCenter ? "text-center" : "text-left"), children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "div",
          {
            "data-field": "cta",
            className: ctaClass(theme),
            style: ctaInlineStyle(theme),
            children: cta
          }
        ) }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { "data-field": "cta", style: { display: "none" }, "aria-hidden": true })
      ] })
    }
  );
}

// src/components/templates/QuotePost.tsx
var import_jsx_runtime5 = __toESM(require_jsx_runtime(), 1);
function hexToRgb5(hex) {
  const clean = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}
function luminance5(hex) {
  const rgb = hexToRgb5(hex);
  if (!rgb) return null;
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}
function contrastRatio5(foreground, background) {
  const fg = luminance5(foreground);
  const bg = luminance5(background);
  if (fg === null || bg === null) return 21;
  const lighter = Math.max(fg, bg);
  const darker = Math.min(fg, bg);
  return (lighter + 0.05) / (darker + 0.05);
}
function bestTextColor5(background) {
  return contrastRatio5("#0A0A0A", background) >= contrastRatio5("#FFFFFF", background) ? "#0A0A0A" : "#FFFFFF";
}
function readableMutedColor5(mutedText, background, fallbackText) {
  if (contrastRatio5(mutedText, background) >= 3) return mutedText;
  if (contrastRatio5(fallbackText, background) >= 3) return fallbackText;
  return bestTextColor5(background);
}
function headingClass5(theme) {
  const scale = theme.headingScale ?? "large";
  const weight = theme.headingWeight ?? "medium";
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[72px]",
    medium: "text-[90px]",
    large: "text-[112px]",
    oversized: "text-[130px]"
  }[scale];
  const weightClass = {
    light: "font-light",
    regular: "font-normal",
    medium: "font-medium",
    bold: "font-bold",
    black: "font-black"
  }[weight];
  const spacingClass = {
    tight: "tracking-[-0.02em]",
    normal: "tracking-normal",
    wide: "tracking-[0.08em]"
  }[spacing];
  const caseClass = {
    sentence: "",
    uppercase: "uppercase",
    lowercase: "lowercase"
  }[theme.textCase ?? "sentence"];
  return cn(headlineLeadingClass(scale), scaleClass, weightClass, spacingClass, caseClass, theme.tailwindOverrides?.headingClass);
}
function QuotePost({ theme, image, title, subtitle, eyebrow }) {
  const label = eyebrow?.trim() || subtitle?.trim();
  const mutedColor = readableMutedColor5(theme.mutedText, theme.background, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden", style: { background: theme.background, color: theme.text }, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex h-full min-h-0 flex-col gap-[42px] p-[64px]", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
      "div",
      {
        className: "relative h-[42%] min-h-0 shrink-0 overflow-hidden border",
        style: {
          background: theme.surface,
          borderColor: theme.border,
          borderRadius: theme.radiusInner
        },
        children: image ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("img", { "data-field": "hero", src: image, alt: "", className: "h-full w-full object-cover" }) : null
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex min-h-0 flex-1 flex-col items-center justify-center text-center", children: [
      label ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "div",
        {
          "data-field": "eyebrow",
          className: labelClass(theme, "mb-[22px] text-[24px] font-medium"),
          style: { color: mutedColor },
          children: label
        }
      ) : null,
      title ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "h2",
        {
          "data-field": "headline",
          className: cn(
            "max-w-[82%] overflow-hidden",
            headingClass5(theme)
          ),
          style: {
            color: theme.text,
            display: "-webkit-box",
            WebkitLineClamp: 4,
            WebkitBoxOrient: "vertical"
          },
          children: title.split("\n").map((line, i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "block", children: line }, i))
        }
      ) : null,
      subtitle && eyebrow ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "div",
        {
          "data-field": "subheading",
          className: labelClass(theme, "mt-6 text-[26px]"),
          style: { color: mutedColor },
          children: subtitle
        }
      ) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { "data-field": "cta", style: { display: "none" }, "aria-hidden": true })
  ] }) });
}

// src/lib/toggledPreviewProps.ts
var TOGGLED_TEMPLATE_FALLBACK_IMAGE = "https://d3p3fw3rutb1if.cloudfront.net/photos/8577659d-88cf-4cbe-95fa-0102bf14ecd2";
function compactImageUrls(value) {
  return (value ?? []).map((item) => item.trim()).filter(Boolean);
}
function fitTemplateText(value, max) {
  const text = (value ?? "").replace(/\s+/g, " ").trim();
  if (!text) return void 0;
  if (text.length <= max) return text;
  const clipped = text.slice(0, Math.max(0, max - 3)).replace(/\s+\S*$/, "").trim();
  return `${clipped || text.slice(0, Math.max(0, max - 3)).trim()}...`;
}
function toggledFieldsToTemplateProps(theme, fields) {
  const images = compactImageUrls(fields.images);
  const image = fields.image?.trim() || images[0] || TOGGLED_TEMPLATE_FALLBACK_IMAGE;
  const resolvedImages = images.length > 0 ? images : [image];
  return {
    theme,
    title: fitTemplateText(fields.title, 58),
    subtitle: fitTemplateText(fields.subtitle, 132),
    eyebrow: fitTemplateText(fields.eyebrow, 42),
    cta: fitTemplateText(fields.cta, 28),
    visualRecipeId: fields.visualRecipeId,
    meta: fields.meta,
    image,
    images: resolvedImages
  };
}

// src/components/templates/SpecLayoutRenderer.tsx
var import_jsx_runtime6 = __toESM(require_jsx_runtime(), 1);
function areaStyle(area, layer) {
  return {
    position: "absolute",
    left: `${(area.x - 1) / 12 * 100}%`,
    top: `${(area.y - 1) / 12 * 100}%`,
    width: `${area.w / 12 * 100}%`,
    height: `${area.h / 12 * 100}%`,
    zIndex: layer * 10 + 10
  };
}
function canvasBackground(theme, value) {
  if (value === "brand_surface") return theme.surface;
  if (value === "brand_accent") return theme.accent;
  return theme.background;
}
function blockField(block) {
  if (block.field === "title") return "headline";
  if (block.field === "subtitle") return "subheading";
  return block.field;
}
function fieldText(fields, field) {
  if (field === "title") return fields.showHeader === false ? "" : fields.title?.trim() ?? "";
  if (field === "subtitle") return fields.showDescription === false ? "" : fields.subtitle?.trim() ?? "";
  if (field === "eyebrow") return fields.showDescription === false ? "" : fields.eyebrow?.trim() ?? "";
  return fields.showCta === false ? "" : fields.cta?.trim() ?? "";
}
function stackItemField(item) {
  if (item === "headline") return "title";
  if (item === "subtitle") return "subtitle";
  return item;
}
function textTone(theme, tone) {
  if (tone === "muted") return theme.mutedText;
  if (tone === "accent") return theme.accent;
  if (tone === "inverse") return theme.background;
  return theme.text;
}
function textScaleClass(block) {
  if (block.role === "headline") {
    return {
      xs: "text-[42px]",
      sm: "text-[58px]",
      md: "text-[76px]",
      lg: "text-[96px]",
      xl: "text-[124px]"
    }[block.scale];
  }
  if (block.role === "cta") {
    return {
      xs: "text-[18px]",
      sm: "text-[22px]",
      md: "text-[26px]",
      lg: "text-[30px]",
      xl: "text-[34px]"
    }[block.scale];
  }
  return {
    xs: "text-[18px]",
    sm: "text-[24px]",
    md: "text-[32px]",
    lg: "text-[42px]",
    xl: "text-[52px]"
  }[block.scale];
}
function textScalePx(block) {
  if (block.role === "headline") {
    return {
      xs: 42,
      sm: 58,
      md: 76,
      lg: 96,
      xl: 124
    }[block.scale];
  }
  if (block.role === "cta") {
    return {
      xs: 18,
      sm: 22,
      md: 26,
      lg: 30,
      xl: 34
    }[block.scale];
  }
  return {
    xs: 18,
    sm: 24,
    md: 32,
    lg: 42,
    xl: 52
  }[block.scale];
}
function resolvedFontRole(block) {
  return block.fontRole ?? (block.role === "headline" ? "display" : block.role === "label" || block.role === "cta" ? "label" : "body");
}
function fontRoleClass(theme, block) {
  const role = resolvedFontRole(block);
  if (role === "display") return theme.headingClass ?? "font-light tracking-tight";
  if (role === "label") return "font-light uppercase tracking-[0.2em]";
  return theme.bodyClass ?? "font-light leading-relaxed";
}
function textClass(theme, block) {
  const alignClass = {
    left: "text-left items-start",
    center: "text-center items-center",
    right: "text-right items-end"
  }[block.align];
  const roleClass = {
    headline: cn("font-medium", theme.textCase === "uppercase" && "uppercase"),
    body: "font-normal leading-tight",
    label: "font-medium uppercase tracking-[0.22em]",
    cta: theme.ctaStyle === "button" ? "font-medium uppercase tracking-[0.18em]" : "font-medium uppercase tracking-[0.22em]"
  }[block.role];
  const balanceClass = block.role === "headline" || block.role === "body" ? "[text-wrap:balance]" : "";
  return cn("flex min-h-0 flex-col justify-center overflow-visible", alignClass, balanceClass, fontRoleClass(theme, block), textScaleClass(block), roleClass);
}
function textStyle(theme, block) {
  const fontSize = textScalePx(block);
  const hasItalicEmphasis = block.emphasis?.style === "italic" || block.emphasis?.style === "italic_accent";
  const isDisplay = resolvedFontRole(block) === "display";
  const blockPadding = block.backdrop === "none" || !block.backdrop ? {
    paddingTop: block.role === "headline" ? Math.max(12, Math.round(fontSize * 0.14)) : Math.max(4, Math.round(fontSize * 0.12)),
    paddingRight: hasItalicEmphasis || isDisplay ? Math.max(12, Math.round(fontSize * 0.12)) : 0,
    paddingBottom: block.role === "headline" ? Math.max(14, Math.round(fontSize * 0.18)) : Math.max(6, Math.round(fontSize * 0.14)),
    paddingLeft: hasItalicEmphasis || isDisplay ? Math.max(8, Math.round(fontSize * 0.08)) : 0
  } : { padding: 24 };
  const base = {
    color: textTone(theme, block.tone),
    boxSizing: "border-box",
    lineHeight: block.role === "headline" ? isDisplay ? 1.06 : 1.02 : block.role === "body" ? 1.18 : 1.2,
    overflow: "visible",
    textWrap: block.role === "headline" || block.role === "body" ? "balance" : void 0,
    ...blockPadding
  };
  if (block.role === "cta" && theme.ctaStyle === "button") {
    return {
      ...base,
      alignSelf: block.align === "center" ? "center" : block.align === "right" ? "flex-end" : "flex-start",
      background: theme.ctaBackground,
      border: `2px solid ${theme.ctaBackground}`,
      borderRadius: theme.ctaRadiusClass === "rounded-full" ? 999 : theme.ctaRadiusClass === "rounded-none" ? 0 : 12,
      color: theme.ctaText,
      padding: "18px 30px"
    };
  }
  if (block.backdrop === "solid") {
    return { ...base, background: theme.surface, borderRadius: theme.radiusInner };
  }
  if (block.backdrop === "wash") {
    return { ...base, background: "rgba(255,255,255,0.82)", borderRadius: theme.radiusInner };
  }
  return base;
}
function renderEmphasizedText(theme, block, value) {
  const emphasis = block.emphasis;
  const word = emphasis?.word?.trim();
  if (!word || !emphasis || emphasis.style === "none") return value;
  const index = value.toLocaleLowerCase().indexOf(word.toLocaleLowerCase());
  if (index < 0) return value;
  const before = value.slice(0, index);
  const match = value.slice(index, index + word.length);
  const after = value.slice(index + word.length);
  const style = {
    color: emphasis.style === "accent" || emphasis.style === "italic_accent" ? theme.accent : void 0,
    fontStyle: emphasis.style === "italic" || emphasis.style === "italic_accent" ? "italic" : void 0
  };
  if (!after.trim()) {
    const lastWordMatch = before.match(/^(.*?)(\S+)[\s\u00a0]*$/);
    if (lastWordMatch) {
      return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
        lastWordMatch[1],
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { style: { whiteSpace: "nowrap" }, children: [
          lastWordMatch[2],
          "\xA0",
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { "data-spec-emphasis": emphasis.style, style, children: match })
        ] }),
        after
      ] });
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
    before,
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { "data-spec-emphasis": emphasis.style, style, children: match }),
    after
  ] });
}
function balanceTextValue(block, value) {
  if (block.role !== "headline" && block.role !== "body") return value;
  const normalized = value.trim().replace(/\s+/g, " ");
  const words = normalized.split(" ");
  const finalWord = words.at(-1);
  if (words.length < 3 || !finalWord || finalWord.length > 8) return normalized;
  const balancedWords = [...words];
  balancedWords.splice(words.length - 2, 2, `${words[words.length - 2]}\xA0${finalWord}`);
  return balancedWords.join(" ");
}
function imageFrameStyle3(theme, block) {
  if (block.treatment === "floating") {
    return { overflow: "visible" };
  }
  if (block.treatment === "full_bleed") {
    return { overflow: "hidden" };
  }
  if (block.frame === "none") {
    return { overflow: "hidden" };
  }
  if (block.frame === "circle") {
    return {
      overflow: "hidden",
      background: theme.surface,
      border: `1px solid ${theme.border}`,
      borderRadius: 999
    };
  }
  if (block.frame === "editorial_crop") {
    return {
      overflow: "hidden",
      background: theme.surface,
      borderTop: `1px solid ${theme.border}`,
      borderBottom: `1px solid ${theme.border}`,
      borderRadius: 0
    };
  }
  if (block.frame === "thin") {
    return {
      overflow: "hidden",
      background: theme.surface,
      border: `1px solid ${theme.border}`,
      borderRadius: 12,
      padding: 10
    };
  }
  return {
    overflow: "hidden",
    background: theme.surface,
    border: `1px solid ${theme.border}`,
    borderRadius: theme.radiusInner,
    padding: 14
  };
}
function imageClass3(block) {
  if (block.treatment === "floating") return "h-full w-full object-contain";
  return block.fit === "contain" ? "h-full w-full object-contain" : "h-full w-full object-cover";
}
function imageStyle(block) {
  if (block.treatment === "floating") return { objectPosition: "center" };
  if (block.frame === "editorial_crop") return { objectPosition: "center 46%" };
  return {};
}
function panelStyle(theme, block) {
  const background = {
    surface: theme.surface,
    accent: theme.accent,
    translucent: "rgba(255,255,255,0.74)",
    caption_strip: "rgba(255,253,252,0.9)"
  }[block.tone];
  const borderRadius = {
    none: 0,
    soft: theme.radiusInner,
    rounded: theme.radiusCard
  }[block.radius];
  const borderStyle = block.tone === "caption_strip" ? { borderTop: `1px solid ${theme.border}`, borderBottom: `1px solid ${theme.border}` } : block.tone === "translucent" ? { border: `1px solid ${theme.border}`, backdropFilter: "blur(8px)" } : {};
  return { background, borderRadius, ...borderStyle };
}
function dividerStyle(theme, block) {
  const color = block.tone === "accent" ? theme.accent : theme.border;
  const base = {
    ...areaStyle(block.area, block.layer),
    display: "flex",
    alignItems: "center",
    justifyContent: block.style === "short_rule" ? "flex-start" : "center"
  };
  if (block.style === "vertical_rule") {
    return {
      ...base,
      width: 1,
      borderLeft: `1px solid ${color}`
    };
  }
  return {
    ...base,
    borderTop: `1px solid ${color}`,
    width: block.style === "short_rule" ? `${Math.max(8, block.area.w * 5)}%` : base.width
  };
}
function textureStyle(texture) {
  if (!texture || texture === "none") return null;
  if (texture === "soft_paper") {
    return {
      backgroundImage: "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.5) 0, rgba(255,255,255,0) 34%), linear-gradient(135deg, rgba(0,0,0,0.025) 0 1px, transparent 1px 8px)",
      opacity: 0.6
    };
  }
  return {
    backgroundImage: "radial-gradient(circle, rgba(45,41,38,0.11) 0 0.6px, transparent 0.8px)",
    backgroundSize: "8px 8px",
    opacity: 0.16
  };
}
function overlayStyle(theme, overlay) {
  if (!overlay || overlay === "none") return null;
  if (overlay === "top_fade") {
    return { background: "linear-gradient(to bottom, rgba(0,0,0,0.32), rgba(0,0,0,0))" };
  }
  if (overlay === "bottom_fade") {
    return { background: "linear-gradient(to top, rgba(0,0,0,0.38), rgba(0,0,0,0))" };
  }
  return {
    background: `radial-gradient(circle at center, rgba(0,0,0,0) 38%, ${theme.text}1f 100%)`
  };
}
function renderTextBlock(theme, fields, block) {
  const value = balanceTextValue(block, fieldText(fields, block.field));
  const dataField = blockField(block);
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
    "div",
    {
      "data-field": dataField,
      "data-spec-block": block.id,
      className: textClass(theme, block),
      style: { ...areaStyle(block.area, block.layer), ...textStyle(theme, block) },
      children: renderEmphasizedText(theme, block, value)
    },
    block.id
  );
}
function stackVirtualTextBlock(block, item) {
  const role = item === "headline" ? "headline" : item === "subtitle" ? "body" : item === "cta" ? "cta" : "label";
  return {
    id: `${block.id}-${item}`,
    type: "text",
    field: stackItemField(item),
    area: block.area,
    role,
    align: block.align,
    scale: item === "headline" ? block.headlineScale : item === "subtitle" ? block.bodyScale ?? "xs" : "xs",
    tone: item === "headline" ? block.tone ?? "text" : item === "cta" ? "accent" : "muted",
    emphasis: item === "headline" ? block.headlineEmphasis : void 0,
    fontRole: item === "headline" ? "display" : item === "eyebrow" || item === "cta" ? "label" : "body",
    layer: block.layer
  };
}
function stackGap(block, afterItem) {
  const rhythm = block.rhythm;
  if (afterItem === "eyebrow") return rhythm === "tight" ? 18 : rhythm === "editorial" ? 28 : 38;
  if (afterItem === "headline") return rhythm === "tight" ? 22 : rhythm === "editorial" ? 34 : 48;
  if (afterItem === "subtitle") return block.ctaTreatment === "integrated" ? rhythm === "tight" ? 12 : rhythm === "editorial" ? 18 : 24 : rhythm === "tight" ? 20 : rhythm === "editorial" ? 30 : 40;
  return 0;
}
function renderStackDivider(theme, block) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
    "div",
    {
      "aria-hidden": "true",
      "data-spec-stack-divider": block.divider,
      style: {
        alignSelf: block.align === "center" ? "center" : block.align === "right" ? "flex-end" : "flex-start",
        width: block.align === "center" ? 150 : 162,
        borderTop: `1px solid ${theme.border}`
      }
    }
  );
}
function renderTextStackBlock(theme, fields, block) {
  const alignItems = block.align === "center" ? "center" : block.align === "right" ? "flex-end" : "flex-start";
  const textAlign = block.align;
  const padding = block.rhythm === "tight" ? 28 : block.rhythm === "editorial" ? 42 : 58;
  const visibleItems = block.items.filter((item) => item !== "cta" || block.ctaTreatment !== "none");
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
    "div",
    {
      "data-spec-block": block.id,
      "data-spec-text-stack": block.rhythm,
      className: "flex min-h-0 flex-col justify-center overflow-visible",
      style: {
        ...areaStyle(block.area, block.layer),
        alignItems,
        boxSizing: "border-box",
        color: textTone(theme, block.tone ?? "text"),
        padding,
        textAlign
      },
      children: visibleItems.map((item, index) => {
        const textBlock = stackVirtualTextBlock(block, item);
        const rawValue = fieldText(fields, textBlock.field);
        const value = item === "headline" || item === "subtitle" ? balanceTextValue(textBlock, rawValue) : rawValue;
        if (!value) return null;
        const dataField = item === "headline" ? "headline" : item === "subtitle" ? "subheading" : item;
        const isLast = index === visibleItems.length - 1;
        const showDivider = block.divider === "below_subtitle" && item === "subtitle" || block.divider === "above_cta" && visibleItems[index + 1] === "cta";
        return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "flex min-h-0 flex-col", style: { alignItems, marginBottom: isLast ? 0 : stackGap(block, item) }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            "div",
            {
              "data-field": dataField,
              className: cn(
                fontRoleClass(theme, textBlock),
                textScaleClass(textBlock),
                item === "headline" && "font-medium [text-wrap:balance]",
                item === "eyebrow" && "font-medium uppercase tracking-[0.22em]",
                item === "subtitle" && "font-normal leading-tight [text-wrap:balance]",
                item === "cta" && "font-medium uppercase tracking-[0.22em]"
              ),
              style: {
                color: item === "cta" ? theme.accent : textTone(theme, textBlock.tone),
                lineHeight: item === "headline" ? 1.02 : item === "subtitle" ? 1.18 : 1.2,
                maxWidth: "100%",
                textWrap: item === "headline" || item === "subtitle" ? "balance" : void 0
              },
              children: item === "headline" ? renderEmphasizedText(theme, textBlock, value) : value
            }
          ),
          showDivider ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { style: { marginTop: block.rhythm === "tight" ? 16 : 22 }, children: renderStackDivider(theme, block) }) : null
        ] }, item);
      })
    },
    block.id
  );
}
function renderImageBlock(theme, fields, block) {
  const image = fields.image?.trim() || fields.images?.find((item) => item.trim()) || TOGGLED_TEMPLATE_FALLBACK_IMAGE;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    "div",
    {
      "data-spec-block": block.id,
      "data-brand-image-frame": block.frame,
      "data-brand-image-treatment": block.treatment ?? "normal",
      className: "min-h-0",
      style: { ...areaStyle(block.area, block.layer), ...imageFrameStyle3(theme, block) },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          "img",
          {
            "data-field": "hero",
            src: image,
            alt: "",
            className: imageClass3(block),
            style: imageStyle(block)
          }
        ),
        block.treatment === "muted_overlay" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          "div",
          {
            "aria-hidden": "true",
            className: "pointer-events-none absolute inset-0",
            style: { background: "rgba(245,242,235,0.42)" }
          }
        ) : null
      ]
    },
    block.id
  );
}
function renderBrandMarkBlock(theme, fields, businessName, block) {
  const logoUrl = fields.showLogo === false ? "" : fields.logoUrl?.trim() ?? "";
  const opacity = block.treatment === "prominent" ? 1 : block.treatment === "normal" ? 0.82 : 0.62;
  const maxHeight = block.treatment === "prominent" ? 116 : block.treatment === "normal" ? 86 : 62;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
    "div",
    {
      "data-spec-block": block.id,
      className: "flex items-start justify-end overflow-hidden",
      style: { ...areaStyle(block.area, block.layer), color: theme.text },
      children: logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "img",
        {
          "data-field": "logo",
          src: logoUrl,
          alt: businessName.slice(0, 80),
          className: "max-h-full max-w-full object-contain",
          style: { maxHeight, opacity }
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { "data-field": "logo", className: "text-[22px] font-medium", style: { opacity }, children: businessName })
    },
    block.id
  );
}
function SpecLayoutRenderer({
  theme,
  fields,
  spec,
  businessName
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    "div",
    {
      className: "relative h-full min-h-0 w-full flex-1 overflow-hidden",
      "data-layout-spec-version": "1",
      "data-layout-spec-template": spec.baseTemplate,
      "data-layout-spec-texture": spec.canvas.texture ?? "none",
      "data-layout-spec-overlay": spec.canvas.overlay ?? "none",
      style: { background: canvasBackground(theme, spec.canvas.background), color: theme.text },
      children: [
        textureStyle(spec.canvas.texture) ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          "div",
          {
            "aria-hidden": "true",
            className: "pointer-events-none absolute inset-0",
            style: { zIndex: 1, ...textureStyle(spec.canvas.texture) }
          }
        ) : null,
        spec.blocks.slice().sort((a, b) => a.layer - b.layer).map((block) => {
          if (block.type === "image") return renderImageBlock(theme, fields, block);
          if (block.type === "text") return renderTextBlock(theme, fields, block);
          if (block.type === "text_stack") return renderTextStackBlock(theme, fields, block);
          if (block.type === "brand_mark") return renderBrandMarkBlock(theme, fields, businessName, block);
          if (block.type === "divider") {
            return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { "data-spec-block": block.id, "data-spec-divider": block.style, style: dividerStyle(theme, block) }, block.id);
          }
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            "div",
            {
              "data-spec-block": block.id,
              "data-spec-panel-tone": block.tone,
              style: { ...areaStyle(block.area, block.layer), ...panelStyle(theme, block) }
            },
            block.id
          );
        }),
        overlayStyle(theme, spec.canvas.overlay) ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          "div",
          {
            "aria-hidden": "true",
            className: "pointer-events-none absolute inset-0",
            style: { zIndex: 15, ...overlayStyle(theme, spec.canvas.overlay) }
          }
        ) : null
      ]
    }
  );
}

// src/types/theme.ts
function themeImageFilter(theme) {
  const { brightness, contrast: contrast2, saturation, blur } = theme.image;
  const blurPx = blur === 0 ? "0px" : `${blur}px`;
  return `brightness(${brightness}) contrast(${contrast2}) saturate(${saturation}) blur(${blurPx})`;
}

// src/components/templates/TemplateFrame.tsx
var import_jsx_runtime7 = __toESM(require_jsx_runtime(), 1);
function TemplateFrame({ theme, children, className, variant = "preview", exportOverlay, exportSize }) {
  const isExport = variant === "export";
  const size = exportSize ?? { width: 1080, height: 1350 };
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
    "div",
    {
      "data-export-root": isExport ? "" : void 0,
      className: cn(
        "relative overflow-hidden",
        theme.borderWidthClass,
        theme.tailwindOverrides?.containerClass,
        isExport ? "shrink-0" : "aspect-[4/5] w-full max-w-[420px] sm:max-w-[480px]",
        className
      ),
      style: {
        background: theme.background,
        borderColor: theme.border,
        borderRadius: theme.radiusCard,
        boxShadow: theme.cardShadow,
        fontFamily: theme.fontFamily ? `"${theme.fontFamily}", "Inter", system-ui, -apple-system, sans-serif` : void 0,
        ...isExport ? { width: size.width, height: size.height } : {}
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          "div",
          {
            className: "absolute inset-0 flex min-h-0 w-full flex-col",
            style: { padding: theme.spacing.outer },
            children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
              "div",
              {
                className: "toggled-template-canvas flex min-h-0 w-full flex-1 flex-col",
                "data-text-case": theme.textCase ?? void 0,
                "data-density": theme.density ?? void 0,
                "data-photo-dominance": theme.photoDominance ?? void 0,
                "data-layout-mood": theme.layoutMood ?? void 0,
                "data-text-placement": theme.textPlacement ?? void 0,
                "data-image-frame-style": theme.imageFrameStyle ?? void 0,
                "data-image-crop-style": theme.imageCropStyle ?? void 0,
                "data-overlay-strength": theme.overlayStrength ?? void 0,
                "data-cta-style": theme.ctaStyle ?? void 0,
                "data-visual-world": theme.visualWorldId ?? void 0,
                style: {
                  ["--toggled-img-filter"]: themeImageFilter(theme)
                },
                children
              }
            )
          }
        ),
        exportOverlay
      ]
    }
  );
}

// src/components/templates/TypographyPost.tsx
var import_jsx_runtime8 = __toESM(require_jsx_runtime(), 1);
function hexToRgb6(hex) {
  const clean = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}
function luminance6(hex) {
  const rgb = hexToRgb6(hex);
  if (!rgb) return null;
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}
function contrastRatio6(foreground, background) {
  const fg = luminance6(foreground);
  const bg = luminance6(background);
  if (fg === null || bg === null) return 21;
  const lighter = Math.max(fg, bg);
  const darker = Math.min(fg, bg);
  return (lighter + 0.05) / (darker + 0.05);
}
function bestTextColor6(background) {
  return contrastRatio6("#0A0A0A", background) >= contrastRatio6("#FFFFFF", background) ? "#0A0A0A" : "#FFFFFF";
}
function readableMutedColor6(mutedText, background, fallbackText) {
  if (contrastRatio6(mutedText, background) >= 3) return mutedText;
  if (contrastRatio6(fallbackText, background) >= 3) return fallbackText;
  return bestTextColor6(background);
}
function headingClass6(theme) {
  const scale = theme.headingScale ?? "oversized";
  const weight = theme.headingWeight ?? "medium";
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[84px]",
    medium: "text-[104px]",
    large: "text-[122px]",
    oversized: "text-[140px]"
  }[scale];
  const weightClass = {
    light: "font-light",
    regular: "font-normal",
    medium: "font-medium",
    bold: "font-bold",
    black: "font-black"
  }[weight];
  const spacingClass = {
    tight: "tracking-[-0.02em]",
    normal: "tracking-normal",
    wide: "tracking-[0.08em]"
  }[spacing];
  const caseClass = {
    sentence: "",
    uppercase: "uppercase",
    lowercase: "lowercase"
  }[theme.textCase ?? "sentence"];
  return cn(headlineLeadingClass(scale), scaleClass, weightClass, spacingClass, caseClass, theme.tailwindOverrides?.headingClass);
}
function TypographyPost({ theme, image, title, subtitle, eyebrow }) {
  const topLabel = eyebrow?.trim() ? eyebrow : void 0;
  const mutedColor = readableMutedColor6(theme.mutedText, theme.background, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "relative h-full min-h-0 w-full flex-1 overflow-hidden", style: { background: theme.background, color: theme.text }, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "relative z-10 flex h-full min-h-0 flex-col justify-between p-[64px]", children: [
    topLabel ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "div",
      {
        "data-field": "eyebrow",
        className: labelClass(theme, "text-[26px]"),
        style: { color: mutedColor },
        children: topLabel
      }
    ) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", {}),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "flex min-h-0 flex-1 flex-col justify-center pb-[380px]", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "max-w-[500px]", children: title ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "h2",
      {
        "data-field": "headline",
        className: cn(
          "mb-8",
          headingClass6(theme)
        ),
        style: { color: theme.text },
        children: title.split("\n").map((line, i) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "block", children: line }, i))
      }
    ) : null }) }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { "data-field": "cta", style: { display: "none" }, "aria-hidden": true }),
    image ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "div",
      {
        className: "pointer-events-none absolute bottom-0 right-0 z-[1] overflow-hidden border",
        style: {
          width: "76%",
          height: "38%",
          background: theme.surface,
          borderColor: theme.border,
          borderTopLeftRadius: theme.radiusInner
        },
        children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("img", { "data-field": "hero", src: image, alt: "", className: "h-full w-full object-cover" })
      }
    ) : null
  ] }) });
}

// src/components/templates/BeautyPurposeLayouts.tsx
var import_jsx_runtime9 = __toESM(require_jsx_runtime(), 1);
function lines(value, fallback = []) {
  const parsed = (value ?? "").split(/\n|\||,|;/).map((item) => item.trim()).filter(Boolean).slice(0, 5);
  return parsed.length ? parsed : fallback;
}
function imageSet(props) {
  return [props.image, ...props.images ?? []].filter((item) => Boolean(item));
}
function photoDominance(theme) {
  return theme.photoDominance ?? "balanced";
}
function textPlacementClass(theme) {
  const placement = theme.textPlacement ?? "caption-strip";
  if (placement === "center") return "items-center text-center";
  if (placement === "top-left" || placement === "bottom-left") return "items-start text-left";
  if (placement === "split-panel") return "items-start text-left";
  return theme.textAlign === "center" ? "items-center text-center" : "items-start text-left";
}
function imageClass4(theme) {
  const crop = theme.imageCropStyle ?? "natural";
  if (crop === "framed") return "h-full w-full object-contain";
  return "h-full w-full object-cover";
}
function hexToRgb7(hex) {
  const clean = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}
function luminance7(hex) {
  const rgb = hexToRgb7(hex);
  if (!rgb) return null;
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}
function contrastRatio7(foreground, background) {
  const fg = luminance7(foreground);
  const bg = luminance7(background);
  if (fg === null || bg === null) return 21;
  const lighter = Math.max(fg, bg);
  const darker = Math.min(fg, bg);
  return (lighter + 0.05) / (darker + 0.05);
}
function bestTextColor7(background) {
  return contrastRatio7("#0A0A0A", background) >= contrastRatio7("#FFFFFF", background) ? "#0A0A0A" : "#FFFFFF";
}
function readableMutedColor7(mutedText, background, fallbackText) {
  if (contrastRatio7(mutedText, background) >= 3) return mutedText;
  if (contrastRatio7(fallbackText, background) >= 3) return fallbackText;
  return bestTextColor7(background);
}
function cardHeadingClass(theme, fallbackScale = "large") {
  const scale = theme.headingScale ?? fallbackScale;
  const weight = theme.headingWeight ?? "medium";
  const spacing = theme.letterSpacing ?? "tight";
  const scaleClass = {
    small: "text-[58px]",
    medium: "text-[74px]",
    large: "text-[92px]",
    oversized: "text-[112px]"
  }[scale];
  const weightClass = {
    light: "font-light",
    regular: "font-normal",
    medium: "font-medium",
    bold: "font-bold",
    black: "font-black"
  }[weight];
  const spacingClass = {
    tight: "tracking-[-0.02em]",
    normal: "tracking-normal",
    wide: "tracking-[0.08em]"
  }[spacing];
  const caseClass = {
    sentence: "",
    uppercase: "uppercase",
    lowercase: "lowercase"
  }[theme.textCase ?? "sentence"];
  return cn(headlineLeadingClass(scale), scaleClass, weightClass, spacingClass, caseClass, theme.tailwindOverrides?.headingClass);
}
function BrandPill({ children, theme }) {
  const ctaStyle = theme.ctaStyle ?? "pill";
  if (ctaStyle === "none") return null;
  if (ctaStyle === "text-link") {
    return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "inline-flex w-fit border-b pb-[4px] text-[24px] font-medium", style: { borderColor: theme.accent, color: theme.text }, children });
  }
  if (ctaStyle === "label") {
    return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "inline-flex w-fit text-[20px] font-medium uppercase tracking-[0.22em]", style: { color: theme.accent }, children });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
    "div",
    {
      className: cn(
        "inline-flex w-fit px-[28px] py-[14px] text-[22px] font-semibold uppercase tracking-[0.16em]",
        ctaStyle === "button" ? "rounded-[10px]" : "rounded-full"
      ),
      style: { background: theme.accent, color: theme.ctaText, border: ctaStyle === "button" ? `2px solid ${theme.accent}` : void 0 },
      children
    }
  );
}
function PhotoPost(props) {
  const { theme, image, title, subtitle, eyebrow, cta } = props;
  const dominance = photoDominance(theme);
  const imageFlex = dominance === "high" ? 1.35 : dominance === "low" ? 0.72 : 1;
  const copyPadding = theme.density === "compact" ? 26 : dominance === "high" ? 32 : dominance === "low" ? 58 : 42;
  const mutedOnSurface = readableMutedColor7(theme.mutedText, theme.surface, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "flex h-full min-h-0 w-full flex-1 flex-col gap-[28px] p-[42px]", style: { background: theme.background, color: theme.text }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      "div",
      {
        className: "relative min-h-0 overflow-hidden border",
        style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner, flex: imageFlex },
        children: image ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("img", { "data-field": "hero", src: image, alt: "", className: imageClass4(theme) }) : null
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
      "div",
      {
        className: cn("flex shrink-0 flex-col border", textPlacementClass(theme)),
        style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner, padding: copyPadding },
        children: [
          eyebrow ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "eyebrow", className: labelClass(theme, "mb-[16px] text-[22px] font-medium"), style: { color: mutedOnSurface }, children: eyebrow }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { "data-field": "headline", className: cardHeadingClass(theme, "medium"), style: { color: theme.text }, children: title }),
          subtitle ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { "data-field": "subheading", className: "mt-[18px] max-w-[760px] text-[30px] leading-tight", style: { color: mutedOnSurface }, children: subtitle }) : null,
          cta ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "cta", className: "mt-[26px]", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(BrandPill, { theme, children: cta }) }) : null
        ]
      }
    )
  ] });
}
function SlotsBoard(props) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const photo = imageSet(props)[0];
  const slots = lines(subtitle, ["Tuesday afternoon", "Friday morning", "Limited spaces"]);
  const mutedOnBackground = readableMutedColor7(theme.mutedText, theme.background, theme.text);
  const mutedOnSurface = readableMutedColor7(theme.mutedText, theme.surface, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "flex h-full min-h-0 w-full flex-1 flex-col justify-between p-[58px]", style: { background: theme.background, color: theme.text }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cn("grid gap-[30px]", photo ? "grid-cols-[minmax(0,1fr)_330px] items-start" : "grid-cols-1"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cn("flex flex-col", textPlacementClass(theme)), children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "eyebrow", className: labelClass(theme, "text-[24px] font-medium"), style: { color: mutedOnBackground }, children: eyebrow || "Open appointments" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { "data-field": "headline", className: cn("mt-[28px] max-w-[780px]", cardHeadingClass(theme, "large")), style: { color: theme.text }, children: title || "Slots this week" })
      ] }),
      photo ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        "div",
        {
          className: "relative h-[330px] overflow-hidden border",
          style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner },
          children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("img", { "data-field": "hero", src: photo, alt: "", className: imageClass4(theme) })
        }
      ) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "grid gap-[22px]", children: slots.slice(0, 4).map((slot, index) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
      "div",
      {
        className: "flex items-center justify-between border px-[34px] py-[26px]",
        style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "text-[42px] font-semibold leading-none", style: { color: theme.text }, children: slot }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "text-[22px] uppercase tracking-[0.16em]", style: { color: mutedOnSurface }, children: "available" })
        ]
      },
      `${slot}-${index}`
    )) }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "cta", children: cta ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(BrandPill, { theme, children: cta }) : null })
  ] });
}
function TreatmentSpotlight(props) {
  const { theme, image, title, subtitle, eyebrow, cta } = props;
  const benefits = lines(subtitle, ["Looks polished", "Easy to book", "Made for your routine"]).slice(0, 3);
  const dominance = photoDominance(theme);
  const rows = dominance === "high" ? "62fr 38fr" : dominance === "low" ? "42fr 58fr" : "54fr 46fr";
  const mutedOnSurface = readableMutedColor7(theme.mutedText, theme.surface, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "grid h-full min-h-0 w-full flex-1 gap-[28px] p-[42px]", style: { background: theme.background, color: theme.text, gridTemplateRows: rows }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "relative overflow-hidden border", style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }, children: image ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("img", { "data-field": "hero", src: image, alt: "", className: imageClass4(theme) }) : null }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
      "div",
      {
        className: cn("flex min-h-0 flex-col justify-between border p-[46px]", textPlacementClass(theme)),
        style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cn("flex flex-col", textPlacementClass(theme)), children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "eyebrow", className: labelClass(theme, "text-[22px] font-medium"), style: { color: mutedOnSurface }, children: eyebrow || "Treatment spotlight" }),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { "data-field": "headline", className: cn("mt-[18px]", cardHeadingClass(theme, "large")), style: { color: theme.text }, children: title })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "grid grid-cols-3 gap-[14px]", children: benefits.map((benefit, index) => /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
            "div",
            {
              className: "border px-[20px] py-[18px] text-[24px] leading-tight",
              style: { background: theme.background, borderColor: theme.border, borderRadius: theme.radiusInner, color: theme.text },
              children: benefit
            },
            `${benefit}-${index}`
          )) }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "cta", children: cta ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(BrandPill, { theme, children: cta }) : null })
        ]
      }
    )
  ] });
}
function ProofPost(props) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const imgs = imageSet(props);
  const dominance = photoDominance(theme);
  const imageFlex = dominance === "high" ? 1.35 : dominance === "low" ? 0.78 : 1;
  const mutedOnSurface = readableMutedColor7(theme.mutedText, theme.surface, theme.text);
  const labelText = readableMutedColor7(theme.mutedText, theme.background, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "flex h-full min-h-0 w-full flex-1 flex-col gap-[24px] p-[42px]", style: { background: theme.background, color: theme.text }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "grid min-h-0 grid-cols-2 gap-[24px]", style: { flex: imageFlex }, children: [imgs[0], imgs[1] ?? imgs[0]].map((src, index) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "relative overflow-hidden border", style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }, children: [
      src ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("img", { "data-field": index === 0 ? "hero" : void 0, src, alt: "", className: imageClass4(theme) }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "absolute left-[24px] top-[24px] border px-[20px] py-[10px] text-[20px] uppercase tracking-[0.16em]", style: { background: theme.background, borderColor: theme.border, borderRadius: theme.radiusInner, color: labelText }, children: index === 0 ? "Before" : "After" })
    ] }, `${src}-${index}`)) }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cn("border p-[42px]", textPlacementClass(theme)), style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "eyebrow", className: labelClass(theme, "text-[22px] font-medium"), style: { color: mutedOnSurface }, children: eyebrow || "Client result" }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { "data-field": "headline", className: cn("mt-[12px]", cardHeadingClass(theme, "medium")), style: { color: theme.text }, children: title }),
      subtitle ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { "data-field": "subheading", className: "mt-[14px] text-[28px]", style: { color: mutedOnSurface }, children: subtitle }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { "data-field": "cta", className: "hidden", children: cta })
    ] })
  ] });
}
function ChecklistPost(props) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const photo = imageSet(props)[0];
  const items = lines(subtitle, ["Nails", "Toes", "Brows", "Lashes"]);
  const mutedOnBackground = readableMutedColor7(theme.mutedText, theme.background, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "flex h-full min-h-0 w-full flex-1 flex-col justify-between p-[58px]", style: { background: theme.background, color: theme.text }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cn("flex flex-col", textPlacementClass(theme)), children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "eyebrow", className: labelClass(theme, "text-[24px] font-medium"), style: { color: mutedOnBackground }, children: eyebrow || "Checklist" }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { "data-field": "headline", className: cn("mt-[24px] max-w-[820px]", cardHeadingClass(theme, "large")), style: { color: theme.text }, children: title })
    ] }),
    photo ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      "div",
      {
        className: "relative my-[28px] h-[260px] overflow-hidden border",
        style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner },
        children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("img", { "data-field": "hero", src: photo, alt: "", className: imageClass4(theme) })
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "grid gap-[22px]", children: items.slice(0, photo ? 4 : 5).map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "flex items-center gap-[24px] border px-[32px] py-[24px]", style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: cn("flex h-[44px] w-[44px] items-center justify-center text-[18px] font-semibold uppercase tracking-[0.08em]", theme.ctaStyle === "button" ? "rounded-[8px]" : "rounded-full"), style: { background: theme.accent, color: theme.ctaText }, children: "ok" }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "text-[42px] font-medium leading-tight", style: { color: theme.text }, children: item })
    ] }, `${item}-${index}`)) }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "cta", children: cta ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(BrandPill, { theme, children: cta }) : null })
  ] });
}
function VoucherCard(props) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const photo = imageSet(props)[0];
  const mutedOnBackground = readableMutedColor7(theme.mutedText, theme.background, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "flex h-full min-h-0 w-full flex-1 items-center justify-center p-[48px]", style: { background: theme.surface, color: theme.text }, children: /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cn("flex h-full w-full flex-col justify-between overflow-hidden border p-[58px]", textPlacementClass(theme)), style: { background: theme.background, borderColor: theme.border, borderRadius: theme.radiusInner }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "w-full", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "eyebrow", className: labelClass(theme, "text-[24px] font-medium"), style: { color: mutedOnBackground }, children: eyebrow || "Gift voucher" }),
      photo ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        "div",
        {
          className: "mt-[28px] h-[340px] w-full overflow-hidden border",
          style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner },
          children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("img", { "data-field": "hero", src: photo, alt: "", className: imageClass4(theme) })
        }
      ) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: photo ? "mt-[34px]" : void 0, children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { "data-field": "headline", className: cardHeadingClass(theme, "oversized"), style: { color: theme.text }, children: title || "Gift voucher" }),
      subtitle ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { "data-field": "subheading", className: "mt-[28px] max-w-[720px] text-[34px] leading-tight", style: { color: mutedOnBackground }, children: subtitle }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "flex items-end justify-between gap-[24px]", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "h-[96px] w-[96px] shrink-0 rounded-full", style: { background: theme.accent } }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "cta", children: cta ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(BrandPill, { theme, children: cta }) : null })
    ] })
  ] }) });
}
function NoticePost(props) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const mutedOnBackground = readableMutedColor7(theme.mutedText, theme.background, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cn("flex h-full min-h-0 w-full flex-1 flex-col justify-between p-[64px]", textPlacementClass(theme)), style: { background: theme.background, color: theme.text }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "eyebrow", className: labelClass(theme, "text-[24px] font-medium"), style: { color: mutedOnBackground }, children: eyebrow || "Update" }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { "data-field": "headline", className: cn("max-w-[840px]", cardHeadingClass(theme, "large")), style: { color: theme.text }, children: title }),
      subtitle ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { "data-field": "subheading", className: "mt-[28px] max-w-[760px] text-[34px] leading-tight", style: { color: mutedOnBackground }, children: subtitle }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "cta", children: cta ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(BrandPill, { theme, children: cta }) : null })
  ] });
}
function MenuCard(props) {
  const { theme, title, subtitle, eyebrow, cta } = props;
  const photo = imageSet(props)[0];
  const items = lines(subtitle, ["BIAB refresh", "Gel toes", "Nail art add-on"]);
  const mutedOnSurface = readableMutedColor7(theme.mutedText, theme.surface, theme.text);
  const mutedOnBackground = readableMutedColor7(theme.mutedText, theme.background, theme.text);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cn("flex h-full min-h-0 w-full flex-1 flex-col border p-[56px]", textPlacementClass(theme)), style: { background: theme.surface, borderColor: theme.border, borderRadius: theme.radiusInner, color: theme.text }, children: [
    photo ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      "div",
      {
        className: "relative mb-[34px] h-[300px] w-full overflow-hidden border",
        style: { background: theme.background, borderColor: theme.border, borderRadius: theme.radiusInner },
        children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("img", { "data-field": "hero", src: photo, alt: "", className: imageClass4(theme) })
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { "data-field": "eyebrow", className: labelClass(theme, "text-[24px] font-medium"), style: { color: mutedOnSurface }, children: eyebrow || "Service menu" }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { "data-field": "headline", className: cn("mt-[18px]", cardHeadingClass(theme, "large")), style: { color: theme.text }, children: title }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "mt-[38px] grid gap-[18px]", children: items.slice(0, photo ? 4 : 5).map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[24px] border px-[30px] py-[24px]", style: { background: theme.background, borderColor: theme.border, borderRadius: theme.radiusInner, color: theme.text }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "min-w-0 text-[34px] font-medium leading-tight", children: item }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "text-[22px] uppercase tracking-[0.18em]", style: { color: mutedOnBackground }, children: "bookable" })
    ] }, `${item}-${index}`)) }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "mt-auto", "data-field": "cta", children: cta ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(BrandPill, { theme, children: cta }) : null })
  ] });
}

// src/lib/toggledLayoutSpec.ts
var areaSchema = external_exports.object({
  x: external_exports.number().int().min(1).max(12),
  y: external_exports.number().int().min(1).max(12),
  w: external_exports.number().int().min(1).max(12),
  h: external_exports.number().int().min(1).max(12)
}).strict().superRefine((area, ctx) => {
  if (area.x + area.w - 1 > 12) {
    ctx.addIssue({ code: external_exports.ZodIssueCode.custom, message: "area exceeds grid width" });
  }
  if (area.y + area.h - 1 > 12) {
    ctx.addIssue({ code: external_exports.ZodIssueCode.custom, message: "area exceeds grid height" });
  }
});
var layerSchema = external_exports.union([external_exports.literal(0), external_exports.literal(1), external_exports.literal(2), external_exports.literal(3)]);
var emphasisSchema = external_exports.object({
  word: external_exports.string().min(1).max(80).nullable(),
  style: external_exports.enum(["none", "italic", "accent", "italic_accent"])
}).strict();
var imageBlockSchema = external_exports.object({
  id: external_exports.string().min(1).max(40),
  type: external_exports.literal("image"),
  field: external_exports.literal("image"),
  area: areaSchema,
  fit: external_exports.enum(["cover", "contain"]),
  frame: external_exports.enum(["none", "thin", "soft_card", "circle", "editorial_crop"]),
  treatment: external_exports.enum(["normal", "full_bleed", "floating", "muted_overlay"]).optional(),
  layer: layerSchema
}).strict();
var textBlockSchema = external_exports.object({
  id: external_exports.string().min(1).max(40),
  type: external_exports.literal("text"),
  field: external_exports.enum(["title", "subtitle", "eyebrow", "cta"]),
  area: areaSchema,
  role: external_exports.enum(["headline", "body", "label", "cta"]),
  align: external_exports.enum(["left", "center", "right"]),
  scale: external_exports.enum(["xs", "sm", "md", "lg", "xl"]),
  tone: external_exports.enum(["text", "muted", "accent", "inverse"]),
  backdrop: external_exports.enum(["none", "wash", "solid"]).optional(),
  emphasis: emphasisSchema.optional(),
  fontRole: external_exports.enum(["display", "body", "label"]).optional(),
  layer: layerSchema
}).strict();
var textStackBlockSchema = external_exports.object({
  id: external_exports.string().min(1).max(40),
  type: external_exports.literal("text_stack"),
  area: areaSchema,
  align: external_exports.enum(["left", "center", "right"]),
  rhythm: external_exports.enum(["tight", "editorial", "airy"]),
  items: external_exports.array(external_exports.enum(["eyebrow", "headline", "subtitle", "cta"])).min(2).max(4),
  headlineScale: external_exports.enum(["xs", "sm", "md", "lg", "xl"]),
  bodyScale: external_exports.enum(["xs", "sm", "md"]).optional(),
  tone: external_exports.enum(["text", "muted", "accent", "inverse"]).optional(),
  headlineEmphasis: emphasisSchema.optional(),
  divider: external_exports.enum(["none", "above_cta", "below_subtitle"]).optional(),
  ctaTreatment: external_exports.enum(["integrated", "label", "none"]),
  layer: layerSchema
}).strict();
var brandMarkBlockSchema = external_exports.object({
  id: external_exports.string().min(1).max(40),
  type: external_exports.literal("brand_mark"),
  field: external_exports.literal("logo"),
  area: areaSchema,
  treatment: external_exports.enum(["quiet", "normal", "prominent"]),
  layer: layerSchema
}).strict();
var panelBlockSchema = external_exports.object({
  id: external_exports.string().min(1).max(40),
  type: external_exports.literal("panel"),
  area: areaSchema,
  tone: external_exports.enum(["surface", "accent", "translucent", "caption_strip"]),
  radius: external_exports.enum(["none", "soft", "rounded"]),
  layer: layerSchema
}).strict();
var dividerBlockSchema = external_exports.object({
  id: external_exports.enum(["divider1", "divider2"]),
  type: external_exports.literal("divider"),
  area: areaSchema,
  style: external_exports.enum(["hairline", "short_rule", "vertical_rule"]),
  tone: external_exports.enum(["muted", "accent"]),
  layer: layerSchema
}).strict();
var toggledLayoutSpecV1BlockSchema = external_exports.discriminatedUnion("type", [
  imageBlockSchema,
  textBlockSchema,
  textStackBlockSchema,
  brandMarkBlockSchema,
  panelBlockSchema,
  dividerBlockSchema
]);
var toggledLayoutSpecV1Schema = external_exports.object({
  version: external_exports.literal(1),
  baseTemplate: external_exports.literal("promo"),
  canvas: external_exports.object({
    ratio: external_exports.literal("4:5"),
    padding: external_exports.enum(["none", "tight", "normal", "airy"]),
    background: external_exports.enum(["brand_background", "brand_surface", "brand_accent"]),
    texture: external_exports.enum(["none", "soft_paper", "subtle_grain"]).optional(),
    overlay: external_exports.enum(["none", "top_fade", "bottom_fade", "soft_vignette"]).optional()
  }).strict(),
  blocks: external_exports.array(toggledLayoutSpecV1BlockSchema).min(1).max(10)
}).strict().superRefine((spec, ctx) => {
  const ids = /* @__PURE__ */ new Set();
  let hasImage = false;
  let hasHeadline = false;
  for (const block of spec.blocks) {
    if (ids.has(block.id)) {
      ctx.addIssue({ code: external_exports.ZodIssueCode.custom, message: `duplicate block id: ${block.id}` });
    }
    ids.add(block.id);
    if (block.type === "image" && block.field === "image") hasImage = true;
    if (block.type === "text" && block.field === "title" && block.role === "headline") hasHeadline = true;
    if (block.type === "text_stack" && block.items.includes("headline")) hasHeadline = true;
  }
  if (!hasImage) {
    ctx.addIssue({ code: external_exports.ZodIssueCode.custom, message: "spec requires an image block" });
  }
  if (!hasHeadline) {
    ctx.addIssue({ code: external_exports.ZodIssueCode.custom, message: "spec requires a headline title block" });
  }
});
function parseToggledLayoutSpecV1(value) {
  const parsed = toggledLayoutSpecV1Schema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

// src/lib/creativeFormat.ts
var CREATIVE_FORMAT_BASE_HEIGHT = 1350;
var CREATIVE_FORMAT_DIMENSIONS = {
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
  "9:16": { width: 1080, height: 1920 }
};
var FORMAT_SET = /* @__PURE__ */ new Set(["1:1", "4:5", "9:16"]);
function parseCreativeAspectFormat(value) {
  const t = typeof value === "string" ? value.trim() : "";
  if (FORMAT_SET.has(t)) return t;
  return "4:5";
}
function creativeAspectDimensions(format) {
  return CREATIVE_FORMAT_DIMENSIONS[format];
}

// src/lib/toggledFormatAdaptation.ts
var BASE_H = CREATIVE_FORMAT_BASE_HEIGHT;
var STORY_RATIO_MIN = 1.35;
function storyTypographyScale(r2) {
  return Math.min(1.38, Math.max(1.14, 0.78 + r2 * 0.28));
}
function scaledPx(base, scale) {
  return Math.round(base * scale);
}
function toggledFormatAdaptationCss(width, height, layout) {
  const r2 = height / BASE_H;
  const root = "[data-export-root]";
  const canvas = ".toggled-template-canvas";
  const lines2 = [];
  if (layout === "hero") {
    lines2.push(
      `${root} [data-field="badge"] {
        font-size: 22px !important;
        padding: 10px 20px !important;
        letter-spacing: 0.18em !important;
        line-height: 1.2 !important;
      }`
    );
  }
  if (Math.abs(r2 - 1) < 0.02) {
    lines2.push(`[data-toggled-theme="night-luxe"] [data-field="badge"] { display: none !important; }`);
    return lines2.join("\n");
  }
  if (r2 < 1) {
    const pad = Math.round(64 * Math.max(0.72, r2));
    const scale = Math.max(0.82, Math.min(0.92, 0.78 + r2 * 0.14));
    lines2.push(
      `${root} [class*="p-[64px]"]:not([data-field="badge"]) { padding: ${pad}px !important; }`,
      `${root} [data-field="badge"] { top: ${pad}px !important; left: ${pad}px !important; }`,
      `${canvas} [data-field="headline"] { font-size: calc(1em * ${scale}) !important; }`,
      `${canvas} h1[data-field="headline"], ${canvas} h2[data-field="headline"], ${canvas} div[data-field="headline"] { line-height: 0.88 !important; }`
    );
    if (layout === "hero" || layout === "promo" || layout === "quote") {
      lines2.push(
        `${canvas} [data-field="headline"] { font-size: calc(1em * ${Math.max(0.8, scale - 0.02)}) !important; }`
      );
    }
    if (layout === "split" || layout === "type") {
      lines2.push(`${canvas} [data-field="eyebrow"] { font-size: calc(1em * ${scale}) !important; }`);
    }
    lines2.push(`[data-toggled-theme="night-luxe"] [data-field="badge"] { display: none !important; }`);
    return lines2.join("\n");
  }
  const isStory = r2 >= STORY_RATIO_MIN;
  const extraPad = Math.round(24 * (r2 - 1));
  const bottomPad = 64 + extraPad;
  if (layout === "hero" || layout === "quote") {
    lines2.push(
      `${canvas} .flex.flex-col.justify-end[class*="p-[64px]"] { padding-bottom: ${bottomPad}px !important; }`
    );
  }
  if (layout === "promo") {
    lines2.push(
      `${canvas} .relative[class*="p-[64px]"].flex.flex-1.flex-col { padding-bottom: ${bottomPad}px !important; }`,
      `${canvas} .relative.z-10.flex.min-h-0.flex-1.flex-col.justify-center { justify-content: flex-end !important; }`
    );
  }
  if (isStory) {
    const scale = storyTypographyScale(r2);
    lines2.push(
      `${canvas} [class*="text-[150px]"] { font-size: ${scaledPx(150, scale)}px !important; }`,
      `${canvas} [class*="text-[140px]"] { font-size: ${scaledPx(140, scale)}px !important; }`,
      `${canvas} [class*="text-[130px]"] { font-size: ${scaledPx(130, scale)}px !important; }`,
      `${canvas} [class*="text-[120px]"] { font-size: ${scaledPx(120, scale)}px !important; }`,
      `${canvas} [class*="text-[110px]"] { font-size: ${scaledPx(110, scale)}px !important; }`,
      `${canvas} [class*="text-[80px]"] { font-size: ${scaledPx(80, scale)}px !important; }`,
      `${canvas} [class*="text-[36px]"] { font-size: ${scaledPx(36, scale)}px !important; }`,
      `${canvas} [class*="text-[26px]"] { font-size: ${scaledPx(26, scale)}px !important; }`,
      `${canvas} [class*="text-[22px]"] { font-size: ${scaledPx(22, scale)}px !important; }`,
      `${canvas} [class*="text-[18px]"] { font-size: ${scaledPx(18, scale)}px !important; }`,
      `${canvas} [data-field="eyebrow"] { font-size: ${scaledPx(26, scale)}px !important; }`,
      `${canvas} [data-field="subheading"] { font-size: ${scaledPx(36, scale)}px !important; }`,
      `${canvas} [data-field="cta"] { font-size: ${scaledPx(18, scale)}px !important; }`
    );
    if (layout === "hero") {
      lines2.push(
        `${root} [data-field="badge"] {
          position: absolute !important;
          top: 64px !important;
          left: 64px !important;
          right: auto !important;
          bottom: auto !important;
          z-index: 20 !important;
          width: max-content !important;
          max-width: calc(100% - 128px) !important;
          white-space: nowrap !important;
          transform: none !important;
          box-sizing: border-box !important;
          display: inline-block !important;
          flex: none !important;
          font-size: ${scaledPx(22, scale)}px !important;
        }`
      );
    }
  } else if (layout === "promo" || layout === "quote") {
    lines2.push(`${canvas} [data-field="headline"] { font-size: calc(1em * 1.05) !important; }`);
  }
  lines2.push(`[data-toggled-theme="night-luxe"] [data-field="badge"] { display: none !important; }`);
  return lines2.join("\n");
}

// src/lib/sanitizeTailwindOverrides.ts
var EXACT_ALLOWED = /* @__PURE__ */ new Set([
  "italic",
  "not-italic",
  "uppercase",
  "lowercase",
  "normal-case",
  "underline",
  "no-underline",
  "line-through",
  "border-dashed",
  "border-double"
]);
var PREFIX_ALLOWED = [
  "shadow-",
  "rotate-",
  "-rotate-",
  "skew-x-",
  "-skew-x-",
  "skew-y-",
  "-skew-y-",
  "font-",
  "tracking-",
  "ring-"
];
var BLOCKED_PREFIXES = [
  "absolute",
  "relative",
  "fixed",
  "sticky",
  "inset-",
  "top-",
  "right-",
  "bottom-",
  "left-",
  "z-",
  "w-",
  "h-",
  "min-w-",
  "min-h-",
  "max-w-",
  "max-h-",
  "flex",
  "grid",
  "block",
  "inline",
  "hidden",
  "overflow-",
  "object-",
  "aspect-",
  "p-",
  "m-",
  "gap-",
  "translate-",
  "scale-",
  "-translate-",
  "-scale-",
  "opacity-",
  "pointer-events-"
];
var DANGEROUS_CHARACTERS = /[;{}<>"'\\`@]|url\(|var\(|calc\(|expression/i;
function sanitizeTailwindClassList(raw) {
  if (typeof raw !== "string") return "";
  const validatedClasses = [];
  for (const rawClass of raw.trim().split(/\s+/)) {
    const className = rawClass.trim();
    if (!className || className.length > 80) continue;
    if (className.includes("[") || className.includes("]")) continue;
    if (DANGEROUS_CHARACTERS.test(className)) continue;
    if (BLOCKED_PREFIXES.some((prefix) => className.startsWith(prefix))) continue;
    if (EXACT_ALLOWED.has(className) || PREFIX_ALLOWED.some((prefix) => className.startsWith(prefix))) {
      validatedClasses.push(className);
    }
  }
  return validatedClasses.slice(0, 12).join(" ");
}
function sanitizeTailwindOverrides(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return void 0;
  const overrides = raw;
  const containerClass = sanitizeTailwindClassList(overrides.containerClass);
  const headingClass7 = sanitizeTailwindClassList(overrides.headingClass);
  const cardClass = sanitizeTailwindClassList(overrides.cardClass);
  if (!containerClass && !headingClass7 && !cardClass) return void 0;
  return {
    ...containerClass ? { containerClass } : {},
    ...headingClass7 ? { headingClass: headingClass7 } : {},
    ...cardClass ? { cardClass } : {}
  };
}

// src/lib/brandVisualProfile.ts
var HEX = /^#[0-9a-fA-F]{6}$/;
var SHORT_HEX = /^#[0-9a-fA-F]{3}$/;
var NORMAL_BRAND_STYLE_ID = "normal";
function asString(value) {
  return typeof value === "string" && value.trim() ? value.trim() : void 0;
}
function asNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function oneOf(value, allowed) {
  return typeof value === "string" && allowed.includes(value) ? value : void 0;
}
function isHex(value) {
  return typeof value === "string" && HEX.test(value);
}
function normalizeHex(value) {
  if (typeof value !== "string") return void 0;
  const trimmed = value.trim();
  if (HEX.test(trimmed)) return trimmed;
  if (!SHORT_HEX.test(trimmed)) return void 0;
  const [, r2, g, b] = trimmed;
  return `#${r2}${r2}${g}${g}${b}${b}`;
}
function hasDefinedValue(overrides) {
  return Object.values(overrides).some((value) => value !== void 0);
}
function isRecord(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}
function isBrandStyleCacheEntry(value) {
  if (!isRecord(value)) return false;
  const source = value.source;
  return typeof value.id === "string" && value.id.trim().length > 0 && typeof value.label === "string" && value.label.trim().length > 0 && (source === "brand_defaults" || source === "style_reference") && (value.referenceUrl === null || typeof value.referenceUrl === "string") && (value.contributingReferenceUrls === void 0 || Array.isArray(value.contributingReferenceUrls) && value.contributingReferenceUrls.every((url) => typeof url === "string")) && isRecord(value.profile);
}
function isBrandStyleProfileCacheV2(raw) {
  if (!isRecord(raw) || raw.schemaVersion !== 2 || !Array.isArray(raw.styles)) return false;
  return raw.styles.some(isBrandStyleCacheEntry);
}
function getBrandStyleCacheEntries(raw) {
  if (!isBrandStyleProfileCacheV2(raw)) return [];
  return raw.styles.filter(isBrandStyleCacheEntry).slice(0, 8);
}
function getActiveBrandStyleId(raw) {
  if (!isBrandStyleProfileCacheV2(raw)) return void 0;
  return typeof raw.activeStyleId === "string" && raw.activeStyleId.trim() ? raw.activeStyleId.trim() : void 0;
}
function resolveActiveBrandStyleProfile(raw) {
  const styles = getBrandStyleCacheEntries(raw);
  if (styles.length === 0) return raw;
  const activeStyleId = getActiveBrandStyleId(raw);
  const activeStyle = styles.find((style) => style.id === activeStyleId) ?? styles.find((style) => style.id === NORMAL_BRAND_STYLE_ID) ?? styles[0];
  return activeStyle?.profile ?? null;
}
function luminance8(hex) {
  const clean = hex.replace("#", "");
  const r2 = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r2) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}
function contrast(a, b) {
  const lighter = Math.max(luminance8(a), luminance8(b));
  const darker = Math.min(luminance8(a), luminance8(b));
  return (lighter + 0.05) / (darker + 0.05);
}
function bestTextFor(bg) {
  return contrast(bg, "#0A0A0A") >= contrast(bg, "#FFFFFF") ? "#0A0A0A" : "#FFFFFF";
}
function repairBrandContrast(overrides) {
  const next = { ...overrides };
  const background = isHex(next.backgroundColor) ? next.backgroundColor : void 0;
  const surface = isHex(next.surfaceColor) ? next.surfaceColor : background;
  if (background && (!isHex(next.textColor) || contrast(background, next.textColor) < 4.5)) {
    next.textColor = bestTextFor(background);
  }
  if (background && (!isHex(next.mutedTextColor) || contrast(background, next.mutedTextColor) < 3)) {
    next.mutedTextColor = next.textColor === "#FFFFFF" ? "#D9D9D9" : "#4A4A4A";
  }
  if (surface && next.textColor && contrast(surface, next.textColor) < 4.5) {
    next.textColor = bestTextFor(surface);
  }
  return next;
}
function profileToBrandOverrides(raw, fallbackFontOrOptions) {
  const activeProfile = resolveActiveBrandStyleProfile(raw);
  if (!activeProfile || typeof activeProfile !== "object" || Array.isArray(activeProfile)) return null;
  const c = activeProfile;
  const options = typeof fallbackFontOrOptions === "string" ? { fallbackFont: fallbackFontOrOptions } : fallbackFontOrOptions ?? {};
  const accentColor = normalizeHex(c.accentColor);
  const backgroundColor = normalizeHex(c.backgroundColor);
  const textColor = normalizeHex(c.textColor);
  const mutedTextColor = normalizeHex(c.mutedTextColor);
  const surfaceColor = normalizeHex(c.surfaceColor);
  const borderColor = normalizeHex(c.borderColor);
  const primaryColor = normalizeHex(c.primaryColor) ?? accentColor;
  const secondaryColor = normalizeHex(c.secondaryColor);
  const overrides = {
    primaryColor,
    secondaryColor,
    fontFamily: asString(c.fontFamily) ?? options.fallbackFont,
    backgroundColor,
    textColor,
    mutedTextColor,
    accentColor,
    surfaceColor,
    borderColor,
    heroOverlay: asString(c.heroOverlay),
    promoVariant: c.promoVariant === "stacked" || c.promoVariant === "fullbleed" ? c.promoVariant : void 0,
    ctaRadiusClass: asString(c.ctaRadiusClass),
    radiusCard: asString(c.radiusCard),
    innerSpacing: asNumber(c.innerSpacing),
    headingStyle: oneOf(c.headingStyle, ["light-editorial", "bold-uppercase", "modern-medium", "serif-elegant", "heavy-condensed"]),
    imageBrightness: asNumber(c.imageBrightness),
    imageContrast: asNumber(c.imageContrast),
    imageSaturation: asNumber(c.imageSaturation),
    textAlign: c.textAlign === "left" || c.textAlign === "center" ? c.textAlign : void 0,
    photoDominance: c.photoDominance === "high" || c.photoDominance === "balanced" || c.photoDominance === "low" ? c.photoDominance : void 0,
    logoTreatment: c.logoTreatment === "hidden" || c.logoTreatment === "subtle" || c.logoTreatment === "visible" ? c.logoTreatment : void 0,
    textCase: c.textCase === "sentence" || c.textCase === "uppercase" || c.textCase === "lowercase" ? c.textCase : void 0,
    density: c.density === "airy" || c.density === "balanced" || c.density === "compact" ? c.density : void 0,
    referenceInfluence: c.referenceInfluence === "low" || c.referenceInfluence === "medium" || c.referenceInfluence === "high" ? c.referenceInfluence : void 0,
    headingScale: oneOf(c.headingScale, ["small", "medium", "large", "oversized"]),
    headingWeight: oneOf(c.headingWeight, ["light", "regular", "medium", "bold", "black"]),
    letterSpacing: oneOf(c.letterSpacing, ["tight", "normal", "wide"]),
    layoutMood: oneOf(c.layoutMood, ["editorial", "minimal", "premium", "bold", "playful", "clinical"]),
    textPlacement: oneOf(c.textPlacement, ["top-left", "bottom-left", "center", "split-panel", "caption-strip"]),
    imageFrameStyle: oneOf(c.imageFrameStyle, ["none", "thin-border", "soft-card", "editorial-crop", "full-bleed", "drop-shadow", "double-frame", "border"]),
    imageCropStyle: oneOf(c.imageCropStyle, ["natural", "detail", "full-bleed", "framed", "square", "circle", "portrait", "original"]),
    overlayStrength: oneOf(c.overlayStrength, ["none", "soft", "medium", "strong"]),
    borderWeight: oneOf(c.borderWeight, ["none", "hairline", "standard", "bold"]),
    brandMarkPosition: oneOf(c.brandMarkPosition, ["none", "top-right", "bottom-left", "bottom-right"]),
    ctaStyle: oneOf(c.ctaStyle, ["none", "text-link", "pill", "button", "label"]),
    visualWorldId: oneOf(c.visualWorldId, ["y2k_webcore", "soft_luxury", "editorial_luxury", "bold_editorial", "clinical_minimal", "clean_premium"]),
    visualWorldConfidence: asNumber(c.visualWorldConfidence),
    visualWorldNotes: asString(c.visualWorldNotes),
    visualWorldTraits: Array.isArray(c.visualWorldTraits) ? c.visualWorldTraits.filter((item) => typeof item === "string" && item.trim().length > 0).slice(0, 8) : void 0,
    selectedReferenceDirection: asString(c.selectedReferenceDirection),
    typographyCategory: asString(c.typographyCategory),
    bodyTextTreatment: asString(c.bodyTextTreatment),
    layoutFamily: asString(c.layoutFamily) ?? asString(c.baseThemeId),
    contentDensity: asString(c.contentDensity) ?? asString(c.density),
    imageTreatment: asString(c.imageTreatment),
    contrastLevel: asString(c.contrastLevel),
    secondaryAccentColor: normalizeHex(c.secondaryAccentColor),
    motifCompositionRules: Array.isArray(c.motifCompositionRules) ? c.motifCompositionRules.filter((item) => typeof item === "string" && item.trim().length > 0).slice(0, 8) : void 0,
    tailwindOverrides: sanitizeTailwindOverrides(c.tailwindOverrides),
    harmonizeImagesEnabled: typeof options.harmonizeImagesEnabled === "boolean" ? options.harmonizeImagesEnabled : void 0
  };
  if (!hasDefinedValue(overrides)) return null;
  return repairBrandContrast(overrides);
}

// src/server/renderToggledDocument.tsx
var import_jsx_runtime10 = __toESM(require_jsx_runtime(), 1);
var THEME_MAP = {
  "studio-minimal": studioMinimal,
  "downtown-muse": downtownMuse,
  "night-luxe": nightLuxe,
  "editorial-luxury": editorialLuxury
};
function hexLuminance(hex) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return 0.5;
  const r2 = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r2) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}
var HEADING_STYLE_PROPS = {
  "light-editorial": { weight: "font-light", tracking: "tracking-tight", transform: "", leading: "leading-[0.9]" },
  "bold-uppercase": { weight: "font-black", tracking: "tracking-[-0.08em]", transform: "uppercase", leading: "leading-[0.85]" },
  "modern-medium": { weight: "font-medium", tracking: "tracking-[-0.03em]", transform: "", leading: "leading-[0.92]" },
  "serif-elegant": { weight: "font-light", tracking: "tracking-[-0.02em]", transform: "", leading: "leading-[0.92]" },
  "heavy-condensed": { weight: "font-bold", tracking: "tracking-[-0.06em]", transform: "uppercase", leading: "leading-[0.85]" }
};
function generatedThemeToBrandOverrides(cache, options) {
  return profileToBrandOverrides(cache, options);
}
function applyBrandOverrides(base, overrides) {
  if (!overrides) return base;
  if (!Object.values(overrides).some((v) => v !== void 0)) return base;
  const safeOverrides = repairBrandContrast(overrides);
  const theme = { ...base };
  if (safeOverrides.backgroundColor) theme.background = safeOverrides.backgroundColor;
  if (safeOverrides.textColor) theme.text = safeOverrides.textColor;
  if (safeOverrides.mutedTextColor) theme.mutedText = safeOverrides.mutedTextColor;
  if (safeOverrides.surfaceColor) {
    theme.surface = safeOverrides.surfaceColor;
    theme.splitTextPanelBg = safeOverrides.surfaceColor;
    theme.promoCardBackground = safeOverrides.surfaceColor;
  }
  if (safeOverrides.borderColor) theme.border = safeOverrides.borderColor;
  const accent = safeOverrides.accentColor || safeOverrides.primaryColor;
  if (accent) {
    const isLight = hexLuminance(accent) > 0.45;
    theme.accent = accent;
    theme.ctaBackground = accent;
    theme.ctaText = isLight ? "#0a0a0a" : "#ffffff";
    theme.promoTitleColor = accent;
    theme.moodboardLabelBg = accent;
    theme.moodboardLabelText = isLight ? "#0a0a0a" : "#ffffff";
    if (theme.heroBadge) {
      theme.heroBadge = {
        ...theme.heroBadge,
        className: theme.heroBadge.className?.replace(/bg-\[#[0-9a-fA-F]+\]/, `bg-[${accent}]`).replace(/bg-\[\w+\]/, `bg-[${accent}]`) ?? theme.heroBadge.className
      };
    }
  }
  if (safeOverrides.heroOverlay) theme.heroOverlay = safeOverrides.heroOverlay;
  if (safeOverrides.promoVariant) theme.promoVariant = safeOverrides.promoVariant;
  if (safeOverrides.ctaRadiusClass) theme.ctaRadiusClass = safeOverrides.ctaRadiusClass;
  if (safeOverrides.radiusCard) {
    theme.radiusCard = safeOverrides.radiusCard;
    const outerPx = parseFloat(safeOverrides.radiusCard);
    if (!isNaN(outerPx)) {
      theme.radiusInner = `${Math.max(0, outerPx - 8)}px`;
    }
  }
  if (safeOverrides.innerSpacing !== void 0) {
    theme.spacing = { ...theme.spacing, inner: safeOverrides.innerSpacing };
  }
  if (safeOverrides.density === "airy") {
    theme.spacing = { outer: Math.max(theme.spacing.outer, 18), inner: Math.max(theme.spacing.inner, 26) };
  } else if (safeOverrides.density === "compact") {
    theme.spacing = { outer: Math.min(theme.spacing.outer, 4), inner: Math.min(theme.spacing.inner, 16) };
  }
  if (safeOverrides.harmonizeImagesEnabled === true && (safeOverrides.imageBrightness !== void 0 || safeOverrides.imageContrast !== void 0 || safeOverrides.imageSaturation !== void 0)) {
    theme.image = {
      brightness: safeOverrides.imageBrightness ?? base.image.brightness,
      contrast: safeOverrides.imageContrast ?? base.image.contrast,
      saturation: safeOverrides.imageSaturation ?? base.image.saturation,
      blur: base.image.blur
    };
  }
  if (safeOverrides.fontFamily) theme.fontFamily = safeOverrides.fontFamily;
  if (safeOverrides.headingStyle) {
    theme.headingProps = HEADING_STYLE_PROPS[safeOverrides.headingStyle];
  }
  if (safeOverrides.textAlign) theme.textAlign = safeOverrides.textAlign;
  if (safeOverrides.photoDominance) theme.photoDominance = safeOverrides.photoDominance;
  if (safeOverrides.logoTreatment) theme.logoTreatment = safeOverrides.logoTreatment;
  if (safeOverrides.textCase) theme.textCase = safeOverrides.textCase;
  if (safeOverrides.labelCategory) theme.labelCategory = safeOverrides.labelCategory;
  if (safeOverrides.density) theme.density = safeOverrides.density;
  if (safeOverrides.referenceInfluence) theme.referenceInfluence = safeOverrides.referenceInfluence;
  if (safeOverrides.headingScale) theme.headingScale = safeOverrides.headingScale;
  if (safeOverrides.headingWeight) theme.headingWeight = safeOverrides.headingWeight;
  if (safeOverrides.letterSpacing) theme.letterSpacing = safeOverrides.letterSpacing;
  if (safeOverrides.layoutMood) theme.layoutMood = safeOverrides.layoutMood;
  if (safeOverrides.textPlacement) theme.textPlacement = safeOverrides.textPlacement;
  if (safeOverrides.imageFrameStyle) theme.imageFrameStyle = safeOverrides.imageFrameStyle;
  if (safeOverrides.imageCropStyle) theme.imageCropStyle = safeOverrides.imageCropStyle;
  if (safeOverrides.overlayStrength) theme.overlayStrength = safeOverrides.overlayStrength;
  if (safeOverrides.borderWeight) theme.borderWeight = safeOverrides.borderWeight;
  if (safeOverrides.brandMarkPosition) theme.brandMarkPosition = safeOverrides.brandMarkPosition;
  if (safeOverrides.ctaStyle) theme.ctaStyle = safeOverrides.ctaStyle;
  if (safeOverrides.visualWorldId) theme.visualWorldId = safeOverrides.visualWorldId;
  if (safeOverrides.visualWorldConfidence !== void 0) theme.visualWorldConfidence = safeOverrides.visualWorldConfidence;
  if (safeOverrides.visualWorldNotes) theme.visualWorldNotes = safeOverrides.visualWorldNotes;
  if (safeOverrides.visualWorldTraits) theme.visualWorldTraits = safeOverrides.visualWorldTraits;
  if (safeOverrides.selectedReferenceDirection) theme.selectedReferenceDirection = safeOverrides.selectedReferenceDirection;
  if (safeOverrides.tailwindOverrides) theme.tailwindOverrides = safeOverrides.tailwindOverrides;
  return theme;
}
function resolveBrandTheme(themeId, overrides) {
  return applyBrandOverrides(THEME_MAP[themeId], overrides);
}
function toggledVisibilityCss(f) {
  const lines2 = [];
  if (f.showHeader === false) {
    lines2.push(
      '[data-field="headline"],[data-field="moodboardTitle"]{display:none!important}'
    );
  }
  if (f.showDescription === false) {
    lines2.push(
      '[data-field="subheading"],[data-field="eyebrow"],[data-field="body"],[data-field="caption"],[data-field="moodboardEyebrow"]{display:none!important}'
    );
  }
  if (f.showCta === false) {
    lines2.push('[data-field="cta"]{display:none!important}');
  }
  if (f.showLogo === false) {
    lines2.push('[data-field="logo"]{display:none!important}');
  }
  if (f.showInstagramHandle === false) {
    lines2.push('[data-field="instagram"]{display:none!important}');
  }
  return lines2.join("\n");
}
function ToggledSsrChrome({ fields, businessName, theme }) {
  const logoTreatment = theme.logoTreatment ?? "subtle";
  const markPosition = theme.brandMarkPosition ?? "top-right";
  const showChrome = logoTreatment !== "hidden" && markPosition !== "none";
  const rawLogoUrl = fields.logoUrl?.trim() ?? "";
  const hasWorkspaceLogo = Boolean(rawLogoUrl);
  const logoUrl = showChrome && fields.showLogo !== false && hasWorkspaceLogo ? rawLogoUrl : "";
  const handle = fields.instagramHandle?.trim().replace(/^@/, "") ?? "";
  const textMark = showChrome && !hasWorkspaceLogo && fields.showInstagramHandle !== false ? handle ? `@${handle}` : businessName.trim() : "";
  const subtle = logoTreatment !== "visible";
  const isBottom = markPosition.startsWith("bottom");
  const isLeft = markPosition.endsWith("left");
  const markStyle = {
    top: isBottom ? "auto" : 24,
    bottom: isBottom ? 24 : "auto",
    left: isLeft ? 24 : "auto",
    right: isLeft ? "auto" : 24
  };
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
    "div",
    {
      "data-brand-mark": "true",
      className: "pointer-events-none absolute z-30 flex flex-col gap-2",
      style: { ...markStyle, alignItems: isLeft ? "flex-start" : "flex-end", color: theme.text },
      children: [
        logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          "img",
          {
            "data-field": "logo",
            src: logoUrl,
            alt: businessName.slice(0, 80),
            className: "max-w-[200px]",
            style: { height: "auto", maxHeight: subtle ? 78 : 120, opacity: subtle ? 0.72 : 1 }
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { "data-field": "logo", style: { display: "none" } }),
        textMark ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          "div",
          {
            "data-field": "instagram",
            className: "text-[22px] text-white/75",
            style: { opacity: subtle ? 0.62 : 0.88, color: theme.text },
            children: textMark
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { "data-field": "instagram", style: { display: "none" }, "aria-hidden": true })
      ]
    }
  );
}
function fieldsToTemplateProps(theme, f) {
  return toggledFieldsToTemplateProps(theme, f);
}
function renderLayoutInner(theme, layout, props) {
  switch (layout) {
    case "hero":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(HeroCampaign, { ...props });
    case "split":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(EditorialSplit, { ...props });
    case "type":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(TypographyPost, { ...props });
    case "grid":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(MoodboardGrid, { ...props });
    case "promo":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(PromoCard, { ...props });
    case "quote":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(QuotePost, { ...props });
    case "photo":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(PhotoPost, { ...props });
    case "slots":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(SlotsBoard, { ...props });
    case "treatment":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(TreatmentSpotlight, { ...props });
    case "proof":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(ProofPost, { ...props });
    case "checklist":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(ChecklistPost, { ...props });
    case "voucher":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(VoucherCard, { ...props });
    case "notice":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(NoticePost, { ...props });
    case "menu":
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(MenuCard, { ...props });
    default:
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(HeroCampaign, { ...props });
  }
}
var SYSTEM_FONTS = /* @__PURE__ */ new Set([
  "inter",
  "system-ui",
  "sans-serif",
  "serif",
  "monospace",
  "helvetica",
  "helvetica neue",
  "arial",
  "georgia",
  "times new roman",
  "trebuchet ms",
  "verdana",
  "courier new",
  "impact"
]);
function normalizeGoogleFontFamily(raw) {
  const trimmed = normalizeCssFontFamily(raw);
  if (!trimmed) return null;
  const normalized = trimmed.toLowerCase();
  if (SYSTEM_FONTS.has(normalized) || normalized === "inter") return null;
  return trimmed;
}
function normalizeCssFontFamily(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().slice(0, 120);
  if (!trimmed) return null;
  if (!/^[A-Za-z0-9 +&'.-]+$/.test(trimmed)) return null;
  return trimmed;
}
function buildFontLinks(brandFontFamily) {
  const base = `
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;900&display=block" />`;
  const normalized = normalizeGoogleFontFamily(brandFontFamily);
  if (!normalized) return base;
  const encoded = encodeURIComponent(normalized).replace(/%20/g, "+");
  return `${base}
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encoded}:wght@300;400;500;600;700;900&display=block" />`;
}
function renderToggledDocument(input) {
  const theme = resolveBrandTheme(input.themeId, input.brandOverrides);
  const layoutSpec = parseToggledLayoutSpecV1(input.fields.layoutSpec);
  const frameTheme = layoutSpec ? { ...theme, spacing: { ...theme.spacing, outer: 0 } } : theme;
  const props = fieldsToTemplateProps(theme, input.fields);
  const businessName = input.businessName?.trim() || "Brand";
  const inner = layoutSpec ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(SpecLayoutRenderer, { theme, fields: input.fields, spec: layoutSpec, businessName }) : renderLayoutInner(theme, input.layoutId, props);
  const chrome = layoutSpec ? null : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(ToggledSsrChrome, { fields: input.fields, businessName, theme });
  const exportSize = {
    width: input.width ?? 1080,
    height: input.height ?? 1350
  };
  const cardMarkup = (0, import_server.renderToStaticMarkup)(
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { "data-toggled-layout": input.layoutId, "data-toggled-theme": input.themeId, "data-toggled-ssr": "1", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(TemplateFrame, { theme: frameTheme, variant: "export", exportOverlay: chrome, exportSize, children: inner }) })
  );
  const bundledCss = input.bundledCss ?? (true ? '*,:after,:before{--tw-border-spacing-x:0;--tw-border-spacing-y:0;--tw-translate-x:0;--tw-translate-y:0;--tw-rotate:0;--tw-skew-x:0;--tw-skew-y:0;--tw-scale-x:1;--tw-scale-y:1;--tw-pan-x: ;--tw-pan-y: ;--tw-pinch-zoom: ;--tw-scroll-snap-strictness:proximity;--tw-gradient-from-position: ;--tw-gradient-via-position: ;--tw-gradient-to-position: ;--tw-ordinal: ;--tw-slashed-zero: ;--tw-numeric-figure: ;--tw-numeric-spacing: ;--tw-numeric-fraction: ;--tw-ring-inset: ;--tw-ring-offset-width:0px;--tw-ring-offset-color:#fff;--tw-ring-color:rgba(59,130,246,.5);--tw-ring-offset-shadow:0 0 #0000;--tw-ring-shadow:0 0 #0000;--tw-shadow:0 0 #0000;--tw-shadow-colored:0 0 #0000;--tw-blur: ;--tw-brightness: ;--tw-contrast: ;--tw-grayscale: ;--tw-hue-rotate: ;--tw-invert: ;--tw-saturate: ;--tw-sepia: ;--tw-drop-shadow: ;--tw-backdrop-blur: ;--tw-backdrop-brightness: ;--tw-backdrop-contrast: ;--tw-backdrop-grayscale: ;--tw-backdrop-hue-rotate: ;--tw-backdrop-invert: ;--tw-backdrop-opacity: ;--tw-backdrop-saturate: ;--tw-backdrop-sepia: ;--tw-contain-size: ;--tw-contain-layout: ;--tw-contain-paint: ;--tw-contain-style: }::backdrop{--tw-border-spacing-x:0;--tw-border-spacing-y:0;--tw-translate-x:0;--tw-translate-y:0;--tw-rotate:0;--tw-skew-x:0;--tw-skew-y:0;--tw-scale-x:1;--tw-scale-y:1;--tw-pan-x: ;--tw-pan-y: ;--tw-pinch-zoom: ;--tw-scroll-snap-strictness:proximity;--tw-gradient-from-position: ;--tw-gradient-via-position: ;--tw-gradient-to-position: ;--tw-ordinal: ;--tw-slashed-zero: ;--tw-numeric-figure: ;--tw-numeric-spacing: ;--tw-numeric-fraction: ;--tw-ring-inset: ;--tw-ring-offset-width:0px;--tw-ring-offset-color:#fff;--tw-ring-color:rgba(59,130,246,.5);--tw-ring-offset-shadow:0 0 #0000;--tw-ring-shadow:0 0 #0000;--tw-shadow:0 0 #0000;--tw-shadow-colored:0 0 #0000;--tw-blur: ;--tw-brightness: ;--tw-contrast: ;--tw-grayscale: ;--tw-hue-rotate: ;--tw-invert: ;--tw-saturate: ;--tw-sepia: ;--tw-drop-shadow: ;--tw-backdrop-blur: ;--tw-backdrop-brightness: ;--tw-backdrop-contrast: ;--tw-backdrop-grayscale: ;--tw-backdrop-hue-rotate: ;--tw-backdrop-invert: ;--tw-backdrop-opacity: ;--tw-backdrop-saturate: ;--tw-backdrop-sepia: ;--tw-contain-size: ;--tw-contain-layout: ;--tw-contain-paint: ;--tw-contain-style: }/*! tailwindcss v3.4.17 | MIT License | https://tailwindcss.com*/*,:after,:before{box-sizing:border-box;border:0 solid #e5e7eb}:after,:before{--tw-content:""}:host,html{line-height:1.5;-webkit-text-size-adjust:100%;-moz-tab-size:4;-o-tab-size:4;tab-size:4;font-family:Inter,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;font-feature-settings:normal;font-variation-settings:normal;-webkit-tap-highlight-color:transparent}body{margin:0;line-height:inherit}hr{height:0;color:inherit;border-top-width:1px}abbr:where([title]){-webkit-text-decoration:underline dotted;text-decoration:underline dotted}h1,h2,h3,h4,h5,h6{font-size:inherit;font-weight:inherit}a{color:inherit;text-decoration:inherit}b,strong{font-weight:bolder}code,kbd,pre,samp{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,Liberation Mono,Courier New,monospace;font-feature-settings:normal;font-variation-settings:normal;font-size:1em}small{font-size:80%}sub,sup{font-size:75%;line-height:0;position:relative;vertical-align:baseline}sub{bottom:-.25em}sup{top:-.5em}table{text-indent:0;border-color:inherit;border-collapse:collapse}button,input,optgroup,select,textarea{font-family:inherit;font-feature-settings:inherit;font-variation-settings:inherit;font-size:100%;font-weight:inherit;line-height:inherit;letter-spacing:inherit;color:inherit;margin:0;padding:0}button,select{text-transform:none}button,input:where([type=button]),input:where([type=reset]),input:where([type=submit]){-webkit-appearance:button;background-color:transparent;background-image:none}:-moz-focusring{outline:auto}:-moz-ui-invalid{box-shadow:none}progress{vertical-align:baseline}::-webkit-inner-spin-button,::-webkit-outer-spin-button{height:auto}[type=search]{-webkit-appearance:textfield;outline-offset:-2px}::-webkit-search-decoration{-webkit-appearance:none}::-webkit-file-upload-button{-webkit-appearance:button;font:inherit}summary{display:list-item}blockquote,dd,dl,figure,h1,h2,h3,h4,h5,h6,hr,p,pre{margin:0}fieldset{margin:0}fieldset,legend{padding:0}menu,ol,ul{list-style:none;margin:0;padding:0}dialog{padding:0}textarea{resize:vertical}input::-moz-placeholder,textarea::-moz-placeholder{opacity:1;color:#9ca3af}input::placeholder,textarea::placeholder{opacity:1;color:#9ca3af}[role=button],button{cursor:pointer}:disabled{cursor:default}audio,canvas,embed,iframe,img,object,svg,video{display:block;vertical-align:middle}img,video{max-width:100%;height:auto}[hidden]:where(:not([hidden=until-found])){display:none}.pointer-events-none{pointer-events:none}.visible{visibility:visible}.fixed{position:fixed}.absolute{position:absolute}.relative{position:relative}.sticky{position:sticky}.inset-0{inset:0}.-right-\\[28px\\]{right:-28px}.bottom-0{bottom:0}.bottom-\\[120px\\]{bottom:120px}.bottom-\\[12px\\]{bottom:12px}.bottom-\\[24px\\]{bottom:24px}.bottom-\\[42px\\]{bottom:42px}.bottom-\\[50px\\]{bottom:50px}.bottom-\\[70px\\]{bottom:70px}.bottom-\\[72px\\]{bottom:72px}.left-0{left:0}.left-\\[22px\\]{left:22px}.left-\\[24px\\]{left:24px}.left-\\[32px\\]{left:32px}.left-\\[38px\\]{left:38px}.left-\\[52px\\]{left:52px}.left-\\[54px\\]{left:54px}.left-\\[92px\\]{left:92px}.right-0{right:0}.right-\\[38px\\]{right:38px}.right-\\[40px\\]{right:40px}.right-\\[42px\\]{right:42px}.right-\\[52px\\]{right:52px}.right-\\[54px\\]{right:54px}.top-0{top:0}.top-\\[150px\\]{top:150px}.top-\\[22px\\]{top:22px}.top-\\[24px\\]{top:24px}.top-\\[30px\\]{top:30px}.top-\\[54px\\]{top:54px}.z-10{z-index:10}.z-20{z-index:20}.z-30{z-index:30}.z-\\[1\\]{z-index:1}.m-\\[34px\\]{margin:34px}.mx-\\[52px\\]{margin-left:52px;margin-right:52px}.my-\\[28px\\]{margin-top:28px;margin-bottom:28px}.mb-0{margin-bottom:0}.mb-4{margin-bottom:1rem}.mb-8{margin-bottom:2rem}.mb-\\[16px\\]{margin-bottom:16px}.mb-\\[18px\\]{margin-bottom:18px}.mb-\\[22px\\]{margin-bottom:22px}.mb-\\[34px\\]{margin-bottom:34px}.mr-\\[14px\\]{margin-right:14px}.mt-6{margin-top:1.5rem}.mt-\\[10px\\]{margin-top:10px}.mt-\\[12px\\]{margin-top:12px}.mt-\\[14px\\]{margin-top:14px}.mt-\\[18px\\]{margin-top:18px}.mt-\\[24px\\]{margin-top:24px}.mt-\\[26px\\]{margin-top:26px}.mt-\\[28px\\]{margin-top:28px}.mt-\\[30px\\]{margin-top:30px}.mt-\\[34px\\]{margin-top:34px}.mt-\\[38px\\]{margin-top:38px}.mt-\\[42px\\]{margin-top:42px}.mt-\\[52px\\]{margin-top:52px}.mt-auto{margin-top:auto}.\\!block{display:block!important}.block{display:block}.inline{display:inline}.flex{display:flex}.inline-flex{display:inline-flex}.grid{display:grid}.hidden{display:none}.aspect-\\[4\\/5\\]{aspect-ratio:4/5}.h-\\[178px\\]{height:178px}.h-\\[18px\\]{height:18px}.h-\\[20px\\]{height:20px}.h-\\[260px\\]{height:260px}.h-\\[300px\\]{height:300px}.h-\\[330px\\]{height:330px}.h-\\[340px\\]{height:340px}.h-\\[42\\%\\]{height:42%}.h-\\[44px\\]{height:44px}.h-\\[46\\%\\]{height:46%}.h-\\[58\\%\\]{height:58%}.h-\\[58px\\]{height:58px}.h-\\[86px\\]{height:86px}.h-\\[96px\\]{height:96px}.h-full{height:100%}.h-px{height:1px}.max-h-full{max-height:100%}.min-h-0{min-height:0}.w-\\[112px\\]{width:112px}.w-\\[18px\\]{width:18px}.w-\\[190px\\]{width:190px}.w-\\[44px\\]{width:44px}.w-\\[58px\\]{width:58px}.w-\\[86px\\]{width:86px}.w-\\[96px\\]{width:96px}.w-fit{width:-moz-fit-content;width:fit-content}.w-full{width:100%}.min-w-0{min-width:0}.max-w-\\[200px\\]{max-width:200px}.max-w-\\[420px\\]{max-width:420px}.max-w-\\[460px\\]{max-width:460px}.max-w-\\[500px\\]{max-width:500px}.max-w-\\[520px\\]{max-width:520px}.max-w-\\[560px\\]{max-width:560px}.max-w-\\[620px\\]{max-width:620px}.max-w-\\[640px\\]{max-width:640px}.max-w-\\[660px\\]{max-width:660px}.max-w-\\[680px\\]{max-width:680px}.max-w-\\[720px\\]{max-width:720px}.max-w-\\[760px\\]{max-width:760px}.max-w-\\[78\\%\\]{max-width:78%}.max-w-\\[780px\\]{max-width:780px}.max-w-\\[82\\%\\]{max-width:82%}.max-w-\\[820px\\]{max-width:820px}.max-w-\\[840px\\]{max-width:840px}.max-w-\\[880px\\]{max-width:880px}.max-w-full{max-width:100%}.flex-1{flex:1 1 0%}.shrink-0{flex-shrink:0}.-rotate-0{--tw-rotate:-0deg}.-rotate-0,.-rotate-1{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.-rotate-1{--tw-rotate:-1deg}.-rotate-12{--tw-rotate:-12deg}.-rotate-12,.-rotate-180{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.-rotate-180{--tw-rotate:-180deg}.-rotate-2{--tw-rotate:-2deg}.-rotate-2,.-rotate-3{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.-rotate-3{--tw-rotate:-3deg}.-rotate-45{--tw-rotate:-45deg}.-rotate-45,.-rotate-6{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.-rotate-6{--tw-rotate:-6deg}.-rotate-90{--tw-rotate:-90deg}.-rotate-90,.rotate-0{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.rotate-0{--tw-rotate:0deg}.rotate-1{--tw-rotate:1deg}.rotate-1,.rotate-12{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.rotate-12{--tw-rotate:12deg}.rotate-180{--tw-rotate:180deg}.rotate-180,.rotate-2{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.rotate-2{--tw-rotate:2deg}.rotate-3{--tw-rotate:3deg}.rotate-3,.rotate-45{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.rotate-45{--tw-rotate:45deg}.rotate-6{--tw-rotate:6deg}.rotate-6,.rotate-90{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.rotate-90{--tw-rotate:90deg}.-skew-x-0{--tw-skew-x:-0deg}.-skew-x-0,.-skew-x-1{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.-skew-x-1{--tw-skew-x:-1deg}.-skew-x-12{--tw-skew-x:-12deg}.-skew-x-12,.-skew-x-2{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.-skew-x-2{--tw-skew-x:-2deg}.-skew-x-3{--tw-skew-x:-3deg}.-skew-x-3,.-skew-x-6{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.-skew-x-6{--tw-skew-x:-6deg}.-skew-y-0{--tw-skew-y:-0deg}.-skew-y-0,.-skew-y-1{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.-skew-y-1{--tw-skew-y:-1deg}.-skew-y-12{--tw-skew-y:-12deg}.-skew-y-12,.-skew-y-2{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.-skew-y-2{--tw-skew-y:-2deg}.-skew-y-3{--tw-skew-y:-3deg}.-skew-y-3,.-skew-y-6{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.-skew-y-6{--tw-skew-y:-6deg}.skew-x-0{--tw-skew-x:0deg}.skew-x-0,.skew-x-1{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.skew-x-1{--tw-skew-x:1deg}.skew-x-12{--tw-skew-x:12deg}.skew-x-12,.skew-x-2{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.skew-x-2{--tw-skew-x:2deg}.skew-x-3{--tw-skew-x:3deg}.skew-x-3,.skew-x-6{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.skew-x-6{--tw-skew-x:6deg}.skew-y-0{--tw-skew-y:0deg}.skew-y-0,.skew-y-1{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.skew-y-1{--tw-skew-y:1deg}.skew-y-12{--tw-skew-y:12deg}.skew-y-12,.skew-y-2{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.skew-y-2{--tw-skew-y:2deg}.skew-y-3{--tw-skew-y:3deg}.skew-y-3,.skew-y-6{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.skew-y-6{--tw-skew-y:6deg}.transform{transform:translate(var(--tw-translate-x),var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))}.grid-cols-1{grid-template-columns:repeat(1,minmax(0,1fr))}.grid-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}.grid-cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}.grid-cols-\\[44fr_56fr\\]{grid-template-columns:44fr 56fr}.grid-cols-\\[54fr_46fr\\]{grid-template-columns:54fr 46fr}.grid-cols-\\[55fr_45fr\\]{grid-template-columns:55fr 45fr}.grid-cols-\\[auto_1fr_auto\\]{grid-template-columns:auto 1fr auto}.grid-cols-\\[minmax\\(0\\2c 1fr\\)_330px\\]{grid-template-columns:minmax(0,1fr) 330px}.grid-cols-\\[minmax\\(0\\2c 1fr\\)_auto\\]{grid-template-columns:minmax(0,1fr) auto}.grid-rows-2{grid-template-rows:repeat(2,minmax(0,1fr))}.grid-rows-\\[54fr_46fr\\]{grid-template-rows:54fr 46fr}.grid-rows-\\[58fr_42fr\\]{grid-template-rows:58fr 42fr}.grid-rows-\\[auto_1fr_auto\\]{grid-template-rows:auto 1fr auto}.flex-col{flex-direction:column}.items-start{align-items:flex-start}.items-end{align-items:flex-end}.items-center{align-items:center}.justify-end{justify-content:flex-end}.justify-center{justify-content:center}.justify-between{justify-content:space-between}.gap-2{gap:.5rem}.gap-4{gap:1rem}.gap-\\[10px\\]{gap:10px}.gap-\\[12px\\]{gap:12px}.gap-\\[14px\\]{gap:14px}.gap-\\[16px\\]{gap:16px}.gap-\\[18px\\]{gap:18px}.gap-\\[20px\\]{gap:20px}.gap-\\[22px\\]{gap:22px}.gap-\\[24px\\]{gap:24px}.gap-\\[28px\\]{gap:28px}.gap-\\[30px\\]{gap:30px}.gap-\\[34px\\]{gap:34px}.gap-\\[42px\\]{gap:42px}.overflow-hidden{overflow:hidden}.overflow-visible{overflow:visible}.truncate{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rounded{border-radius:.25rem}.rounded-\\[10px\\]{border-radius:10px}.rounded-\\[28px\\]{border-radius:28px}.rounded-\\[8px\\]{border-radius:8px}.rounded-full{border-radius:9999px}.rounded-none{border-radius:0}.border{border-width:1px}.border-2,.border-\\[2px\\]{border-width:2px}.border-\\[3px\\]{border-width:3px}.border-\\[4px\\]{border-width:4px}.border-b{border-bottom-width:1px}.border-b-\\[3px\\]{border-bottom-width:3px}.border-b-\\[4px\\]{border-bottom-width:4px}.border-t{border-top-width:1px}.border-dashed{border-style:dashed}.border-double{border-style:double}.border-black{--tw-border-opacity:1;border-color:rgb(0 0 0/var(--tw-border-opacity,1))}.bg-\\[\\#FF4FA2\\]{--tw-bg-opacity:1;background-color:rgb(255 79 162/var(--tw-bg-opacity,1))}.bg-black\\/70{background-color:rgba(0,0,0,.7)}.bg-white{--tw-bg-opacity:1;background-color:rgb(255 255 255/var(--tw-bg-opacity,1))}.bg-gradient-to-b{background-image:linear-gradient(to bottom,var(--tw-gradient-stops))}.bg-gradient-to-t{background-image:linear-gradient(to top,var(--tw-gradient-stops))}.from-black\\/10{--tw-gradient-from:rgba(0,0,0,.1) var(--tw-gradient-from-position);--tw-gradient-to:transparent var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)}.from-black\\/60{--tw-gradient-from:rgba(0,0,0,.6) var(--tw-gradient-from-position);--tw-gradient-to:transparent var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)}.via-transparent{--tw-gradient-to:transparent var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),transparent var(--tw-gradient-via-position),var(--tw-gradient-to)}.to-black\\/10{--tw-gradient-to:rgba(0,0,0,.1) var(--tw-gradient-to-position)}.to-black\\/30{--tw-gradient-to:rgba(0,0,0,.3) var(--tw-gradient-to-position)}.object-contain{-o-object-fit:contain;object-fit:contain}.object-cover{-o-object-fit:cover;object-fit:cover}.p-\\[24px\\]{padding:24px}.p-\\[32px\\]{padding:32px}.p-\\[34px\\]{padding:34px}.p-\\[42px\\]{padding:42px}.p-\\[46px\\]{padding:46px}.p-\\[48px\\]{padding:48px}.p-\\[52px\\]{padding:52px}.p-\\[54px\\]{padding:54px}.p-\\[56px\\]{padding:56px}.p-\\[58px\\]{padding:58px}.p-\\[62px\\]{padding:62px}.p-\\[64px\\]{padding:64px}.px-5{padding-left:1.25rem;padding-right:1.25rem}.px-\\[10px\\]{padding-left:10px;padding-right:10px}.px-\\[18px\\]{padding-left:18px;padding-right:18px}.px-\\[20px\\]{padding-left:20px;padding-right:20px}.px-\\[22px\\]{padding-left:22px;padding-right:22px}.px-\\[24px\\]{padding-left:24px;padding-right:24px}.px-\\[26px\\]{padding-left:26px;padding-right:26px}.px-\\[28px\\]{padding-left:28px;padding-right:28px}.px-\\[30px\\]{padding-left:30px;padding-right:30px}.px-\\[32px\\]{padding-left:32px;padding-right:32px}.px-\\[34px\\]{padding-left:34px;padding-right:34px}.px-\\[40px\\]{padding-left:40px;padding-right:40px}.px-\\[42px\\]{padding-left:42px;padding-right:42px}.py-3{padding-top:.75rem;padding-bottom:.75rem}.py-\\[10px\\]{padding-top:10px;padding-bottom:10px}.py-\\[12px\\]{padding-top:12px;padding-bottom:12px}.py-\\[14px\\]{padding-top:14px;padding-bottom:14px}.py-\\[16px\\]{padding-top:16px;padding-bottom:16px}.py-\\[18px\\]{padding-top:18px;padding-bottom:18px}.py-\\[22px\\]{padding-top:22px;padding-bottom:22px}.py-\\[24px\\]{padding-top:24px;padding-bottom:24px}.py-\\[26px\\]{padding-top:26px;padding-bottom:26px}.pb-\\[12px\\]{padding-bottom:12px}.pb-\\[18px\\]{padding-bottom:18px}.pb-\\[36px\\]{padding-bottom:36px}.pb-\\[380px\\]{padding-bottom:380px}.pb-\\[4px\\]{padding-bottom:4px}.pb-\\[6px\\]{padding-bottom:6px}.pt-\\[12px\\]{padding-top:12px}.pt-\\[18px\\]{padding-top:18px}.pt-\\[58px\\]{padding-top:58px}.text-left{text-align:left}.text-center{text-align:center}.text-right{text-align:right}.font-heading{font-family:Plus Jakarta Sans,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif}.font-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,Liberation Mono,Courier New,monospace}.font-sans{font-family:Inter,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif}.font-serif{font-family:ui-serif,Georgia,Cambria,Times New Roman,Times,serif}.text-2xl{font-size:1.5rem;line-height:2rem}.text-3xl{font-size:1.875rem;line-height:2.25rem}.text-4xl{font-size:2.25rem;line-height:2.5rem}.text-5xl{font-size:3rem;line-height:1}.text-\\[104px\\]{font-size:104px}.text-\\[106px\\]{font-size:106px}.text-\\[10px\\]{font-size:10px}.text-\\[110px\\]{font-size:110px}.text-\\[112px\\]{font-size:112px}.text-\\[116px\\]{font-size:116px}.text-\\[118px\\]{font-size:118px}.text-\\[122px\\]{font-size:122px}.text-\\[124px\\]{font-size:124px}.text-\\[130px\\]{font-size:130px}.text-\\[138px\\]{font-size:138px}.text-\\[140px\\]{font-size:140px}.text-\\[142px\\]{font-size:142px}.text-\\[15px\\]{font-size:15px}.text-\\[18px\\]{font-size:18px}.text-\\[20px\\]{font-size:20px}.text-\\[210px\\]{font-size:210px}.text-\\[22px\\]{font-size:22px}.text-\\[24px\\]{font-size:24px}.text-\\[26px\\]{font-size:26px}.text-\\[28px\\]{font-size:28px}.text-\\[30px\\]{font-size:30px}.text-\\[32px\\]{font-size:32px}.text-\\[34px\\]{font-size:34px}.text-\\[38px\\]{font-size:38px}.text-\\[42px\\]{font-size:42px}.text-\\[48px\\]{font-size:48px}.text-\\[52px\\]{font-size:52px}.text-\\[56px\\]{font-size:56px}.text-\\[58px\\]{font-size:58px}.text-\\[68px\\]{font-size:68px}.text-\\[70px\\]{font-size:70px}.text-\\[72px\\]{font-size:72px}.text-\\[74px\\]{font-size:74px}.text-\\[76px\\]{font-size:76px}.text-\\[82px\\]{font-size:82px}.text-\\[84px\\]{font-size:84px}.text-\\[86px\\]{font-size:86px}.text-\\[90px\\]{font-size:90px}.text-\\[92px\\]{font-size:92px}.text-\\[96px\\]{font-size:96px}.text-base{font-size:1rem;line-height:1.5rem}.text-sm{font-size:.875rem;line-height:1.25rem}.text-xs{font-size:.75rem;line-height:1rem}.font-black{font-weight:900}.font-bold{font-weight:700}.font-extrabold{font-weight:800}.font-extralight{font-weight:200}.font-light{font-weight:300}.font-medium{font-weight:500}.font-normal{font-weight:400}.font-semibold{font-weight:600}.font-thin{font-weight:100}.uppercase{text-transform:uppercase}.lowercase{text-transform:lowercase}.normal-case{text-transform:none}.italic{font-style:italic}.not-italic{font-style:normal}.leading-\\[0\\.85\\]{line-height:.85}.leading-\\[0\\.86\\]{line-height:.86}.leading-\\[0\\.88\\]{line-height:.88}.leading-\\[0\\.92\\]{line-height:.92}.leading-\\[0\\.95\\]{line-height:.95}.leading-\\[0\\.9\\]{line-height:.9}.leading-none{line-height:1}.leading-relaxed{line-height:1.625}.leading-tight{line-height:1.25}.tracking-\\[-0\\.02em\\]{letter-spacing:-.02em}.tracking-\\[-0\\.035em\\]{letter-spacing:-.035em}.tracking-\\[-0\\.03em\\]{letter-spacing:-.03em}.tracking-\\[-0\\.045em\\]{letter-spacing:-.045em}.tracking-\\[-0\\.04em\\]{letter-spacing:-.04em}.tracking-\\[-0\\.055em\\]{letter-spacing:-.055em}.tracking-\\[-0\\.05em\\]{letter-spacing:-.05em}.tracking-\\[-0\\.065em\\]{letter-spacing:-.065em}.tracking-\\[-0\\.06em\\]{letter-spacing:-.06em}.tracking-\\[-0\\.075em\\]{letter-spacing:-.075em}.tracking-\\[-0\\.08em\\]{letter-spacing:-.08em}.tracking-\\[0\\.04em\\]{letter-spacing:.04em}.tracking-\\[0\\.08em\\]{letter-spacing:.08em}.tracking-\\[0\\.12em\\]{letter-spacing:.12em}.tracking-\\[0\\.14em\\]{letter-spacing:.14em}.tracking-\\[0\\.16em\\]{letter-spacing:.16em}.tracking-\\[0\\.18em\\]{letter-spacing:.18em}.tracking-\\[0\\.1em\\]{letter-spacing:.1em}.tracking-\\[0\\.22em\\]{letter-spacing:.22em}.tracking-\\[0\\.24em\\]{letter-spacing:.24em}.tracking-\\[0\\.28em\\]{letter-spacing:.28em}.tracking-\\[0\\.2em\\]{letter-spacing:.2em}.tracking-normal{letter-spacing:0}.tracking-tight{letter-spacing:-.025em}.tracking-tighter{letter-spacing:-.05em}.tracking-wide{letter-spacing:.025em}.tracking-wider{letter-spacing:.05em}.tracking-widest{letter-spacing:.1em}.text-neutral-500{--tw-text-opacity:1;color:rgb(115 115 115/var(--tw-text-opacity,1))}.text-neutral-600{--tw-text-opacity:1;color:rgb(82 82 82/var(--tw-text-opacity,1))}.text-white{--tw-text-opacity:1;color:rgb(255 255 255/var(--tw-text-opacity,1))}.text-white\\/70{color:hsla(0,0%,100%,.7)}.text-white\\/75{color:hsla(0,0%,100%,.75)}.text-white\\/80{color:hsla(0,0%,100%,.8)}.underline{text-decoration-line:underline}.line-through{text-decoration-line:line-through}.no-underline{text-decoration-line:none}.opacity-20{opacity:.2}.opacity-80{opacity:.8}.opacity-95{opacity:.95}.shadow{--tw-shadow:0 1px 3px 0 rgba(0,0,0,.1),0 1px 2px -1px rgba(0,0,0,.1);--tw-shadow-colored:0 1px 3px 0 var(--tw-shadow-color),0 1px 2px -1px var(--tw-shadow-color)}.shadow,.shadow-2xl{box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.shadow-2xl{--tw-shadow:var(--shadow-2xl);--tw-shadow-colored:var(--shadow-2xl)}.shadow-\\[4px_4px_0_rgba\\(0\\2c 0\\2c 0\\2c 0\\.18\\)\\]{--tw-shadow:4px 4px 0 rgba(0,0,0,.18);--tw-shadow-colored:4px 4px 0 var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.shadow-\\[5px_5px_0_rgba\\(0\\2c 0\\2c 0\\2c 0\\.25\\)\\]{--tw-shadow:5px 5px 0 rgba(0,0,0,.25);--tw-shadow-colored:5px 5px 0 var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.shadow-\\[5px_5px_0_rgba\\(0\\2c 0\\2c 0\\2c 0\\.32\\)\\]{--tw-shadow:5px 5px 0 rgba(0,0,0,.32);--tw-shadow-colored:5px 5px 0 var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.shadow-\\[7px_7px_0_rgba\\(0\\2c 0\\2c 0\\2c 0\\.28\\)\\]{--tw-shadow:7px 7px 0 rgba(0,0,0,.28);--tw-shadow-colored:7px 7px 0 var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.shadow-\\[7px_7px_0_rgba\\(0\\2c 0\\2c 0\\2c 0\\.35\\)\\]{--tw-shadow:7px 7px 0 rgba(0,0,0,.35);--tw-shadow-colored:7px 7px 0 var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.shadow-\\[8px_8px_0_rgba\\(0\\2c 0\\2c 0\\2c 0\\.28\\)\\]{--tw-shadow:8px 8px 0 rgba(0,0,0,.28);--tw-shadow-colored:8px 8px 0 var(--tw-shadow-color);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.shadow-\\[8px_8px_0_rgba\\(0\\2c 0\\2c 0\\2c 0\\.35\\)\\]{--tw-shadow:8px 8px 0 rgba(0,0,0,.35);--tw-shadow-colored:8px 8px 0 var(--tw-shadow-color)}.shadow-\\[8px_8px_0_rgba\\(0\\2c 0\\2c 0\\2c 0\\.35\\)\\],.shadow-elegant{box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.shadow-elegant{--tw-shadow:0 10px 30px -10px rgba(0,0,0,.15);--tw-shadow-colored:0 10px 30px -10px var(--tw-shadow-color)}.shadow-glow{--tw-shadow:0 0 30px -5px hsl(var(--primary)/0.4);--tw-shadow-colored:0 0 30px -5px var(--tw-shadow-color)}.shadow-glow,.shadow-inner{box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.shadow-inner{--tw-shadow:inset 0 2px 4px 0 rgba(0,0,0,.05);--tw-shadow-colored:inset 0 2px 4px 0 var(--tw-shadow-color)}.shadow-lg{--tw-shadow:var(--shadow-lg);--tw-shadow-colored:var(--shadow-lg)}.shadow-lg,.shadow-md{box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.shadow-md{--tw-shadow:var(--shadow-md);--tw-shadow-colored:var(--shadow-md)}.shadow-none{--tw-shadow:0 0 #0000;--tw-shadow-colored:0 0 #0000}.shadow-none,.shadow-sm{box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.shadow-sm{--tw-shadow:var(--shadow-sm);--tw-shadow-colored:var(--shadow-sm)}.shadow-xl{--tw-shadow:var(--shadow-xl);--tw-shadow-colored:var(--shadow-xl);box-shadow:var(--tw-ring-offset-shadow,0 0 #0000),var(--tw-ring-shadow,0 0 #0000),var(--tw-shadow)}.ring{--tw-ring-offset-shadow:var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);--tw-ring-shadow:var(--tw-ring-inset) 0 0 0 calc(3px + var(--tw-ring-offset-width)) var(--tw-ring-color)}.ring,.ring-0{box-shadow:var(--tw-ring-offset-shadow),var(--tw-ring-shadow),var(--tw-shadow,0 0 #0000)}.ring-0{--tw-ring-offset-shadow:var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);--tw-ring-shadow:var(--tw-ring-inset) 0 0 0 calc(var(--tw-ring-offset-width)) var(--tw-ring-color)}.ring-1{--tw-ring-offset-shadow:var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);--tw-ring-shadow:var(--tw-ring-inset) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color)}.ring-1,.ring-2{box-shadow:var(--tw-ring-offset-shadow),var(--tw-ring-shadow),var(--tw-shadow,0 0 #0000)}.ring-2{--tw-ring-offset-shadow:var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);--tw-ring-shadow:var(--tw-ring-inset) 0 0 0 calc(2px + var(--tw-ring-offset-width)) var(--tw-ring-color)}.ring-4{--tw-ring-offset-shadow:var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);--tw-ring-shadow:var(--tw-ring-inset) 0 0 0 calc(4px + var(--tw-ring-offset-width)) var(--tw-ring-color)}.ring-4,.ring-8{box-shadow:var(--tw-ring-offset-shadow),var(--tw-ring-shadow),var(--tw-shadow,0 0 #0000)}.ring-8{--tw-ring-offset-shadow:var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);--tw-ring-shadow:var(--tw-ring-inset) 0 0 0 calc(8px + var(--tw-ring-offset-width)) var(--tw-ring-color)}.ring-inset{--tw-ring-inset:inset}.ring-accent{--tw-ring-color:hsl(var(--accent))}.ring-background{--tw-ring-color:hsl(var(--background))}.ring-border{--tw-ring-color:hsl(var(--border))}.ring-foreground{--tw-ring-color:hsl(var(--foreground))}.ring-muted{--tw-ring-color:hsl(var(--muted))}.ring-primary{--tw-ring-color:hsl(var(--primary))}.ring-ring{--tw-ring-color:hsl(var(--ring))}.blur{--tw-blur:blur(8px)}.blur,.drop-shadow{filter:var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)}.drop-shadow{--tw-drop-shadow:drop-shadow(0 1px 2px rgba(0,0,0,.1)) drop-shadow(0 1px 1px rgba(0,0,0,.06))}.drop-shadow-lg{--tw-drop-shadow:drop-shadow(0 10px 8px rgba(0,0,0,.04)) drop-shadow(0 4px 3px rgba(0,0,0,.1))}.drop-shadow-lg,.drop-shadow-sm{filter:var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)}.drop-shadow-sm{--tw-drop-shadow:drop-shadow(0 1px 1px rgba(0,0,0,.05))}.filter{filter:var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)}@keyframes enter{0%{opacity:var(--tw-enter-opacity,1);transform:translate3d(var(--tw-enter-translate-x,0),var(--tw-enter-translate-y,0),0) scale3d(var(--tw-enter-scale,1),var(--tw-enter-scale,1),var(--tw-enter-scale,1)) rotate(var(--tw-enter-rotate,0))}}@keyframes exit{to{opacity:var(--tw-exit-opacity,1);transform:translate3d(var(--tw-exit-translate-x,0),var(--tw-exit-translate-y,0),0) scale3d(var(--tw-exit-scale,1),var(--tw-exit-scale,1),var(--tw-exit-scale,1)) rotate(var(--tw-exit-rotate,0))}}.\\[font-variant-caps\\:small-caps\\]{font-variant-caps:small-caps}.\\[text-wrap\\:balance\\]{text-wrap:balance}@media (min-width:640px){.sm\\:max-w-\\[480px\\]{max-width:480px}.sm\\:text-3xl{font-size:1.875rem;line-height:2.25rem}.sm\\:text-4xl{font-size:2.25rem;line-height:2.5rem}.sm\\:text-5xl{font-size:3rem;line-height:1}.sm\\:text-base{font-size:1rem;line-height:1.5rem}}@media (min-width:768px){.md\\:text-4xl{font-size:2.25rem;line-height:2.5rem}.md\\:text-5xl{font-size:3rem;line-height:1}.md\\:text-6xl{font-size:3.75rem;line-height:1}}' : "");
  const vis = toggledVisibilityCss(input.fields);
  const formatCss = toggledFormatAdaptationCss(exportSize.width, exportSize.height, input.layoutId);
  const brandFontFamily = normalizeCssFontFamily(input.brandOverrides?.fontFamily) ?? void 0;
  const fontLinks = buildFontLinks(brandFontFamily);
  const primaryFontCss = brandFontFamily ? `body { font-family: "${brandFontFamily}", "Inter", system-ui, -apple-system, sans-serif; }` : `body { font-family: "Inter", system-ui, -apple-system, sans-serif; }`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=${exportSize.width}, height=${exportSize.height}, initial-scale=1" />
  <title>toggled.</title>
  ${fontLinks}
  <style>
    html, body { margin: 0; padding: 0; }
    ${primaryFontCss}
    ${bundledCss}
    ${vis}
    ${formatCss}
  </style>
</head>
<body>
  ${cardMarkup}
</body>
</html>`;
}
function renderToggledCreativeDbRow(record) {
  const markers = resolveToggledMarkers(record);
  if (!markers) return null;
  const fields = mergeToggledFieldsFromCreative(record);
  if (!fields) return null;
  const name = typeof record.business_name === "string" && record.business_name.trim() ? record.business_name.trim() : "Brand";
  const format = parseCreativeAspectFormat(record.aspect_ratio);
  const { width, height } = creativeAspectDimensions(format);
  return renderToggledDocument({
    layoutId: markers.layout,
    themeId: markers.theme,
    fields,
    businessName: name,
    width,
    height,
    brandOverrides: record.brandOverrides
  });
}
export {
  buildFontLinks,
  generatedThemeToBrandOverrides,
  mergeToggledFieldsFromCreative,
  normalizeGoogleFontFamily,
  renderToggledCreativeDbRow,
  renderToggledDocument,
  resolveToggledMarkers,
  toggledCampaignSlotsToFields
};
/*! Bundled license information:

react/cjs/react.production.min.js:
  (**
   * @license React
   * react.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react-dom/cjs/react-dom-server-legacy.browser.production.min.js:
  (**
   * @license React
   * react-dom-server-legacy.browser.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react-dom/cjs/react-dom-server.browser.production.min.js:
  (**
   * @license React
   * react-dom-server.browser.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react/cjs/react-jsx-runtime.production.min.js:
  (**
   * @license React
   * react-jsx-runtime.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)
*/
