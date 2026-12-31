var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// node_modules/hono/dist/http-exception.js
var HTTPException = /* @__PURE__ */ __name(class extends Error {
  res;
  status;
  /**
  * Creates an instance of `HTTPException`.
  * @param status - HTTP status code for the exception. Defaults to 500.
  * @param options - Additional options for the exception.
  */
  constructor(status = 500, options) {
    super(options?.message, { cause: options?.cause });
    this.res = options?.res;
    this.status = status;
  }
  /**
  * Returns the response object associated with the exception.
  * If a response object is not provided, a new response is created with the error message and status code.
  * @returns The response object.
  */
  getResponse() {
    if (this.res)
      return new Response(this.res.body, {
        status: this.status,
        headers: this.res.headers
      });
    return new Response(this.message, { status: this.status });
  }
}, "HTTPException");

// node_modules/hono/dist/request/constants.js
var GET_MATCH_RESULT = Symbol();

// node_modules/hono/dist/utils/buffer.js
var bufferToFormData = /* @__PURE__ */ __name((arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
}, "bufferToFormData");

// node_modules/hono/dist/utils/body.js
var MAX_NESTED_OBJECTS = 1e4;
var isRawRequest = /* @__PURE__ */ __name((request) => "headers" in request, "isRawRequest");
var parseBody = /* @__PURE__ */ __name(async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded")
    return parseFormData(request, {
      all,
      dot
    });
  return {};
}, "parseBody");
async function parseFormData(request, options) {
  if (!isRawRequest(request) && request.bodyCache.formData)
    return convertFormDataToBodyData(await request.bodyCache.formData, options);
  const headers = isRawRequest(request) ? request.headers : request.raw.headers;
  const arrayBuffer = await request.arrayBuffer();
  const formDataPromise = bufferToFormData(arrayBuffer, headers.get("Content-Type") || "");
  if (!isRawRequest(request))
    request.bodyCache.formData = formDataPromise;
  const formData = await formDataPromise;
  if (formData)
    return convertFormDataToBodyData(formData, options);
  return {};
}
__name(parseFormData, "parseFormData");
function convertFormDataToBodyData(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  const nestingState = { count: 0 };
  formData.forEach((value, key) => {
    if (!(options.all || key.endsWith("[]")))
      form[key] = value;
    else
      handleParsingAllValues(form, key, value);
  });
  if (options.dot)
    Object.entries(form).forEach(([key, value]) => {
      if (key.includes(".")) {
        handleParsingNestedValues(form, key, value, nestingState);
        delete form[key];
      }
    });
  return form;
}
__name(convertFormDataToBodyData, "convertFormDataToBodyData");
var handleParsingAllValues = /* @__PURE__ */ __name((form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key]))
      form[key].push(value);
    else
      form[key] = [form[key], value];
  } else if (!key.endsWith("[]"))
    form[key] = value;
  else
    form[key] = [value];
}, "handleParsingAllValues");
var handleParsingNestedValues = /* @__PURE__ */ __name((form, key, value, state) => {
  if (/(?:^|\.)(?:__proto__|constructor\.prototype)\./.test(key))
    return;
  let nestedForm = form;
  const keys = key.split(".", 34);
  if (keys.length > 33)
    throwNestingLimitExceeded();
  keys.forEach((key2, index) => {
    if (index === keys.length - 1)
      nestedForm[key2] = value;
    else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        if (state.count++ >= MAX_NESTED_OBJECTS)
          throwNestingLimitExceeded();
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
}, "handleParsingNestedValues");
var throwNestingLimitExceeded = /* @__PURE__ */ __name(() => {
  throw new Error("Nesting limit exceeded");
}, "throwNestingLimitExceeded");

// node_modules/hono/dist/utils/url.js
var splitPath = /* @__PURE__ */ __name((path) => {
  const paths = path.split("/");
  if (paths[0] === "")
    paths.shift();
  return paths;
}, "splitPath");
var splitRoutingPath = /* @__PURE__ */ __name((routePath2) => {
  const { groups, path } = extractGroupsFromPath(routePath2);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
}, "splitRoutingPath");
var extractGroupsFromPath = /* @__PURE__ */ __name((path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match2, index) => {
    const mark = `@${index}`;
    groups.push([mark, match2]);
    return mark;
  });
  return {
    groups,
    path
  };
}, "extractGroupsFromPath");
var replaceGroupMarks = /* @__PURE__ */ __name((paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--)
      if (paths[j].includes(mark)) {
        paths[j] = paths[j].replace(mark, groups[i][1]);
        break;
      }
  }
  return paths;
}, "replaceGroupMarks");
var patternCache = {};
var getPattern = /* @__PURE__ */ __name((label, next) => {
  if (label === "*")
    return "*";
  const match2 = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match2) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match2[2])
        patternCache[cacheKey] = next === "" ? [
          cacheKey,
          match2[1],
          new RegExp(`^(?:${match2[2]})(?=/$)`)
        ] : next && next[0] !== ":" && next[0] !== "*" ? [
          cacheKey,
          match2[1],
          new RegExp(`^(?:${match2[2]})(?=/${next})`)
        ] : [
          label,
          match2[1],
          new RegExp(`^(?:${match2[2]})$`)
        ];
      else
        patternCache[cacheKey] = [
          label,
          match2[1],
          true
        ];
    }
    return patternCache[cacheKey];
  }
  return null;
}, "getPattern");
var tryDecode = /* @__PURE__ */ __name((str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match2) => {
      try {
        return decoder(match2);
      } catch {
        return match2;
      }
    });
  }
}, "tryDecode");
var decodeURIWithPreservedPercent = /* @__PURE__ */ __name((value) => decodeURI(value.includes("%25") ? value.replace(/%25/g, "%2525") : value), "decodeURIWithPreservedPercent");
var getPath = /* @__PURE__ */ __name((request) => {
  const url = request.url;
  const start = url.charCodeAt(0) === 47 ? 0 : url.indexOf("/", url.indexOf(":") + 4);
  let i = start;
  for (; i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const hashIndex = url.indexOf("#", i);
      const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
      const path = url.slice(start, end);
      const decoded = tryDecode(path, decodeURIWithPreservedPercent);
      if (/%(?![0-9A-Fa-f]{2})/.test(path)) {
        const rewritten = new URL("http://localhost");
        rewritten.pathname = decoded.replace(/[\\\t\n\r]/g, encodeURIComponent);
        if (tryDecode(rewritten.pathname, decodeURIWithPreservedPercent) !== decoded)
          return tryDecode(path.replace(/%(?![0-9A-Fa-f]{2})/g, "%25"), decodeURIWithPreservedPercent);
      }
      return decoded;
    } else if (charCode === 63 || charCode === 35)
      break;
  }
  return url.slice(start, i);
}, "getPath");
var getPathNoStrict = /* @__PURE__ */ __name((request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
}, "getPathNoStrict");
var mergePath = /* @__PURE__ */ __name((base, sub, ...rest) => {
  if (rest.length)
    sub = mergePath(sub, ...rest);
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
}, "mergePath");
var checkOptionalParameter = /* @__PURE__ */ __name((path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":"))
    return null;
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment))
      basePath += "/" + segment;
    else if (/\:/.test(segment)) {
      if (segment.charCodeAt(segment.length - 1) === 63) {
        if (results.length === 0 && basePath === "")
          results.push("/");
        else
          results.push(basePath);
        const optionalSegment = segment.slice(0, -1);
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else
        basePath += "/" + segment;
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
}, "checkOptionalParameter");
var tryDecodeURIComponent = /* @__PURE__ */ __name((str) => str.indexOf("%") !== -1 ? tryDecode(str, decodeURIComponent_) : str, "tryDecodeURIComponent");
var _decodeURI = /* @__PURE__ */ __name((value) => {
  if (value.indexOf("+") !== -1)
    value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent(value);
}, "_decodeURI");
var _getQueryParam = /* @__PURE__ */ __name((url, key, multiple) => {
  const hashIndex = url.indexOf("#", 8);
  if (hashIndex !== -1)
    url = url.slice(0, hashIndex);
  let encoded;
  if (!multiple && key && !/[%+&=]/.test(key)) {
    const queryIndex = url.indexOf("?", 8);
    let keyIndex2 = queryIndex;
    if (keyIndex2 === -1)
      return;
    if (!url.startsWith(key, keyIndex2 + 1))
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61 || trailingKeyCode === 38 || isNaN(trailingKeyCode)) {
        if (keyIndex2 > queryIndex && /(?:^|&)[^=&]*[%+]/.test(url.slice(queryIndex + 1, keyIndex2)))
          break;
        if (trailingKeyCode === 61) {
          const valueIndex = keyIndex2 + key.length + 2;
          const endIndex = url.indexOf("&", valueIndex);
          return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
        }
        return "";
      }
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded)
      return;
  }
  const results = /* @__PURE__ */ Object.create(null);
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1)
      valueIndex = -1;
    let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
    if (encoded)
      name = _decodeURI(name);
    keyIndex = nextKeyIndex;
    if (name === "")
      continue;
    let value;
    if (valueIndex === -1)
      value = "";
    else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded)
        value = _decodeURI(value);
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name])))
        results[name] = [];
      results[name].push(value);
    } else
      results[name] ??= value;
  }
  return key ? results[key] : results;
}, "_getQueryParam");
var getQueryParam = _getQueryParam;
var getQueryParams = /* @__PURE__ */ __name((url, key) => {
  return _getQueryParam(url, key, true);
}, "getQueryParams");
var decodeURIComponent_ = decodeURIComponent;

// node_modules/hono/dist/request.js
var HonoRequest = /* @__PURE__ */ __name(class {
  /**
  * `.raw` can get the raw Request object.
  *
  * @see {@link https://hono.dev/docs/api/request#raw}
  *
  * @example
  * ```ts
  * // For Cloudflare Workers
  * app.post('/', async (c) => {
  *   const metadata = c.req.raw.cf?.hostMetadata?
  *   ...
  * })
  * ```
  */
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  /**
  * `.path` can get the pathname of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#path}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const pathname = c.req.path // `/about/me`
  * })
  * ```
  */
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
    const param = this.#getParamValue(paramKey);
    return param && tryDecodeURIComponent(param);
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0)
        decoded[key] = tryDecodeURIComponent(value);
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name)
      return this.raw.headers.get(name) ?? void 0;
    const headerData = /* @__PURE__ */ Object.create(null);
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return parseBody(this, options);
  }
  #cachedBody = (key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody)
      return cachedBody;
    for (const anyCachedKey in bodyCache)
      return bodyCache[anyCachedKey].then((body) => {
        if (anyCachedKey === "json")
          body = JSON.stringify(body);
        const contentType = anyCachedKey === "formData" ? void 0 : raw2.headers.get("content-type");
        return new Response(body, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]();
      });
    return bodyCache[key] = raw2[key]();
  };
  /**
  * `.json()` can parse Request body of type `application/json`
  *
  * @see {@link https://hono.dev/docs/api/request#json}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.json()
  * })
  * ```
  */
  json() {
    return this.#cachedBody("text").then((text) => JSON.parse(text));
  }
  /**
  * `.text()` can parse Request body of type `text/plain`
  *
  * @see {@link https://hono.dev/docs/api/request#text}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.text()
  * })
  * ```
  */
  text() {
    return this.#cachedBody("text");
  }
  /**
  * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
  *
  * @see {@link https://hono.dev/docs/api/request#arraybuffer}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.arrayBuffer()
  * })
  * ```
  */
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  /**
  * `.bytes()` parses the request body as a `Uint8Array`.
  *
  * @see {@link https://hono.dev/docs/api/request#bytes}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.bytes()
  * })
  * ```
  */
  bytes() {
    return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
  }
  /**
  * Parses the request body as a `Blob`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.blob();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#blob
  */
  blob() {
    return this.#cachedBody("blob");
  }
  /**
  * Parses the request body as `FormData`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.formData();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#formdata
  */
  formData() {
    return this.#cachedBody("formData");
  }
  /**
  * Adds validated data to the request.
  *
  * @param target - The target of the validation.
  * @param data - The validated data to add.
  */
  addValidatedData(target, data) {
    (this.#validatedData ??= {})[target] = data;
  }
  valid(target) {
    return this.#validatedData?.[target];
  }
  /**
  * `.url` can get the request url strings.
  *
  * @see {@link https://hono.dev/docs/api/request#url}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const url = c.req.url // `http://localhost:8787/about/me`
  *   ...
  * })
  * ```
  */
  get url() {
    return this.raw.url;
  }
  /**
  * `.method` can get the method name of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#method}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const method = c.req.method // `GET`
  * })
  * ```
  */
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT]() {
    return this.#matchResult;
  }
  /**
  * `.matchedRoutes` can return a matched route in the handler
  *
  * @deprecated
  *
  * Use matchedRoutes helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#matchedroutes}
  *
  * @example
  * ```ts
  * app.use('*', async function logger(c, next) {
  *   await next()
  *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
  *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
  *     console.log(
  *       method,
  *       ' ',
  *       path,
  *       ' '.repeat(Math.max(10 - path.length, 0)),
  *       name,
  *       i === c.req.routeIndex ? '<- respond from here' : ''
  *     )
  *   })
  * })
  * ```
  */
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  /**
  * `.routePath` can retrieve the path registered within the handler
  *
  * @deprecated
  *
  * Use routePath helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#routepath}
  *
  * @example
  * ```ts
  * app.get('/posts/:id', (c) => {
  *   return c.json({ path: c.req.routePath })
  * })
  * ```
  */
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
}, "HonoRequest");

// node_modules/hono/dist/utils/html.js
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = /* @__PURE__ */ __name((value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
}, "raw");
var resolveCallback = /* @__PURE__ */ __name(async (str, phase, preserveCallbacks, context, buffer) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise))
      str = str.toString();
    if (str instanceof Promise)
      str = await str;
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length)
    return Promise.resolve(str);
  if (buffer)
    buffer[0] += str;
  else
    buffer = [str];
  const resStr = Promise.all(callbacks.map((c) => c({
    phase,
    buffer,
    context
  }))).then((res) => Promise.all(res.filter(Boolean).map((str2) => resolveCallback(str2, phase, false, context, buffer))).then(() => buffer[0]));
  if (preserveCallbacks)
    return raw(await resStr, callbacks);
  else
    return resStr;
}, "resolveCallback");

// node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = /* @__PURE__ */ __name((contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
}, "setDefaultContentType");
var createResponseInstance = /* @__PURE__ */ __name((body, init) => new Response(body, init), "createResponseInstance");
var Context = /* @__PURE__ */ __name(class {
  #rawRequest;
  #req;
  /**
  * `.env` can get bindings (environment variables, secrets, KV namespaces, D1 database, R2 bucket etc.) in Cloudflare Workers.
  *
  * @see {@link https://hono.dev/docs/api/context#env}
  *
  * @example
  * ```ts
  * // Environment object for Cloudflare Workers
  * app.get('*', async c => {
  *   const counter = c.env.COUNTER
  * })
  * ```
  */
  env = {};
  #var;
  finalized = false;
  /**
  * `.error` can get the error object from the middleware if the Handler throws an error.
  *
  * @see {@link https://hono.dev/docs/api/context#error}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   await next()
  *   if (c.error) {
  *     // do something...
  *   }
  * })
  * ```
  */
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  /**
  * Creates an instance of the Context class.
  *
  * @param req - The Request object.
  * @param options - Optional configuration options for the context.
  */
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  /**
  * `.req` is the instance of {@link HonoRequest}.
  */
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#event}
  * The FetchEvent associated with the current request.
  *
  * @throws Will throw an error if the context does not have a FetchEvent.
  */
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx)
      return this.#executionCtx;
    else
      throw Error("This context has no FetchEvent");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#executionctx}
  * The ExecutionContext associated with the current request.
  *
  * @throws Will throw an error if the context does not have an ExecutionContext.
  */
  get executionCtx() {
    if (this.#executionCtx)
      return this.#executionCtx;
    else
      throw Error("This context has no ExecutionContext");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#res}
  * The Response object for the current request.
  */
  get res() {
    return this.#res ||= createResponseInstance(null, { headers: this.#preparedHeaders ??= new Headers() });
  }
  /**
  * Sets the Response object for the current request.
  *
  * @param _res - The Response object to set.
  */
  set res(_res) {
    if (this.#res && _res) {
      _res = createResponseInstance(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type")
          continue;
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies)
            _res.headers.append("set-cookie", cookie);
        } else
          _res.headers.set(k, v);
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  /**
  * `.render()` can create a response within a layout.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   return c.render('Hello!')
  * })
  * ```
  */
  render = (...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  };
  /**
  * Sets the layout for the response.
  *
  * @param layout - The layout to set.
  * @returns The layout function.
  */
  setLayout = (layout2) => this.#layout = layout2;
  /**
  * Gets the current layout for the response.
  *
  * @returns The current layout function.
  */
  getLayout = () => this.#layout;
  /**
  * `.setRenderer()` can set the layout in the custom middleware.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```tsx
  * app.use('*', async (c, next) => {
  *   c.setRenderer((content) => {
  *     return c.html(
  *       <html>
  *         <body>
  *           <p>{content}</p>
  *         </body>
  *       </html>
  *     )
  *   })
  *   await next()
  * })
  * ```
  */
  setRenderer = (renderer) => {
    this.#renderer = renderer;
  };
  /**
  * `.header()` can set headers.
  *
  * @see {@link https://hono.dev/docs/api/context#header}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *
  *   // Append multiple headers using the append option (e.g. Vary)
  *   c.header('Vary', 'Accept-Encoding', { append: true })
  *   c.header('Vary', 'User-Agent', { append: true })
  *
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  header = (name, value, options) => {
    if (this.finalized && !this.#res.bodyUsed)
      this.#res = createResponseInstance(this.#res.body, this.#res);
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
    if (value === void 0)
      headers.delete(name);
    else if (options?.append)
      headers.append(name, value);
    else
      headers.set(name, value);
  };
  status = (status) => {
    this.#status = status;
  };
  /**
  * `.set()` can set the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   c.set('message', 'Hono is hot!!')
  *   await next()
  * })
  * ```
  */
  set = (key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  };
  /**
  * `.get()` can use the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   const message = c.get('message')
  *   return c.text(`The message is "${message}"`)
  * })
  * ```
  */
  get = (key) => {
    return this.#var ? this.#var.get(key) : void 0;
  };
  /**
  * `.var` can access the value of a variable.
  *
  * @see {@link https://hono.dev/docs/api/context#var}
  *
  * @example
  * ```ts
  * const result = c.var.client.oneMethod()
  * ```
  */
  get var() {
    if (!this.#var)
      return {};
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    let responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders;
    if (typeof arg === "object" && arg.headers) {
      responseHeaders ??= new Headers();
      for (const [key, value] of new Headers(arg.headers))
        if (key === "set-cookie")
          responseHeaders.append(key, value);
        else
          responseHeaders.set(key, value);
    }
    if (headers) {
      if (!responseHeaders) {
        let count = 0;
        for (const k in headers)
          if (++count > 1 || typeof headers[k] !== "string") {
            responseHeaders = new Headers();
            break;
          }
      }
      if (responseHeaders)
        for (const k in headers) {
          const v = headers[k];
          if (typeof v === "string")
            responseHeaders.set(k, v);
          else {
            responseHeaders.delete(k);
            for (const v2 of v)
              responseHeaders.append(k, v2);
          }
        }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return createResponseInstance(data, {
      status,
      headers: responseHeaders ?? headers
    });
  }
  newResponse = (...args) => this.#newResponse(...args);
  /**
  * `.body()` can return the HTTP response.
  * You can set headers with `.header()` and set HTTP status code with `.status`.
  * This can also be set in `.text()`, `.json()` and so on.
  *
  * @see {@link https://hono.dev/docs/api/context#body}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *   // Set HTTP status code
  *   c.status(201)
  *
  *   // Return the response body
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  body = (data, arg, headers) => this.#newResponse(data, arg, headers);
  /**
  * `.text()` can render text as `Content-Type:text/plain`.
  *
  * @see {@link https://hono.dev/docs/api/context#text}
  *
  * @example
  * ```ts
  * app.get('/say', (c) => {
  *   return c.text('Hello!')
  * })
  * ```
  */
  text = (text, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(text, arg, setDefaultContentType(TEXT_PLAIN, headers));
  };
  /**
  * `.json()` can render JSON as `Content-Type:application/json`.
  *
  * @see {@link https://hono.dev/docs/api/context#json}
  *
  * @example
  * ```ts
  * app.get('/api', (c) => {
  *   return c.json({ message: 'Hello!' })
  * })
  * ```
  */
  json = (object, arg, headers) => {
    return this.#newResponse(JSON.stringify(object), arg, setDefaultContentType("application/json", headers));
  };
  html = (html, arg, headers) => {
    const res = /* @__PURE__ */ __name((html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers)), "res");
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  };
  /**
  * `.redirect()` can Redirect, default status code is 302.
  *
  * @see {@link https://hono.dev/docs/api/context#redirect}
  *
  * @example
  * ```ts
  * app.get('/redirect', (c) => {
  *   return c.redirect('/')
  * })
  * app.get('/redirect-permanently', (c) => {
  *   return c.redirect('/', 301)
  * })
  * ```
  */
  redirect = (location, status) => {
    const locationString = String(location);
    this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
    return this.newResponse(null, status ?? 302);
  };
  /**
  * `.notFound()` can return the Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/context#notfound}
  *
  * @example
  * ```ts
  * app.get('/notfound', (c) => {
  *   return c.notFound()
  * })
  * ```
  */
  notFound = () => {
    this.#notFoundHandler ??= () => createResponseInstance();
    return this.#notFoundHandler(this);
  };
}, "Context");

// node_modules/hono/dist/compose.js
var compose = /* @__PURE__ */ __name((middleware, onError, onNotFound) => {
  return (context, next) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index)
        throw new Error("next() called multiple times");
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        context.req.routeIndex = i;
      } else
        handler = i === middleware.length && next || void 0;
      if (handler)
        try {
          res = await handler(context, () => dispatch(i + 1));
        } catch (err) {
          if (err instanceof Error && onError) {
            context.error = err;
            res = await onError(err, context);
            isError = true;
          } else
            throw err;
        }
      else if (context.finalized === false && onNotFound)
        res = await onNotFound(context);
      if (res && (context.finalized === false || isError))
        context.res = res;
      return context;
    }
    __name(dispatch, "dispatch");
  };
}, "compose");

// node_modules/hono/dist/helper/route/index.js
var matchedRoutes = /* @__PURE__ */ __name((c) => c.req[GET_MATCH_RESULT][0].map(([[, route]]) => route), "matchedRoutes");
var routePath = /* @__PURE__ */ __name((c, index) => matchedRoutes(c).at(index ?? c.req.routeIndex)?.path ?? "", "routePath");

// node_modules/hono/dist/router.js
var METHODS = [
  "get",
  "post",
  "put",
  "delete",
  "options",
  "patch",
  "query"
];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = /* @__PURE__ */ __name(class extends Error {
}, "UnsupportedPathError");

// node_modules/hono/dist/utils/constants.js
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";

// node_modules/hono/dist/utils/mount.js
var countTrailingSlashes = /* @__PURE__ */ __name((path) => {
  let index = path.length;
  while (index > 0 && path.charCodeAt(index - 1) === 47)
    index--;
  return path.length - index;
}, "countTrailingSlashes");
var getPathPrefixLength = /* @__PURE__ */ __name((c, pathPrefix, routePath2) => {
  if (!/[:*]/.test(pathPrefix))
    return pathPrefix.length;
  const path = c.req.path;
  const matchResult = c.req[GET_MATCH_RESULT];
  const paramNames = /* @__PURE__ */ new Set();
  let length = 0;
  for (const part of splitRoutingPath(pathPrefix)) {
    if (part[0] === ":" && part.endsWith("}?"))
      throw new Error(`mount(): Optional regular expression parameters are not supported in "${routePath2}".`);
    const pattern = getPattern(part);
    if (pattern && pattern !== "*") {
      const name = pattern[1];
      if (paramNames.has(name))
        throw new Error(`mount(): Duplicate path parameter "${name}" in "${routePath2}".`);
      paramNames.add(name);
    }
    if (pattern && pattern !== "*" && pattern[2] !== true) {
      const value = matchResult.length === 2 ? matchResult[1][matchResult[0][c.req.routeIndex][1][pattern[1]]] : matchResult[0][c.req.routeIndex][1][pattern[1]];
      length += value.length + 1;
    } else if (pattern || part.endsWith("*")) {
      const end = path.indexOf("/", length + 1);
      length = end === -1 ? path.length : end;
    } else
      length += part.length + 1;
  }
  return length;
}, "getPathPrefixLength");
var createMountedRequest = /* @__PURE__ */ __name((c, pathPrefix, routePath2) => {
  if (/[^/]\*$/.test(routePath2))
    throw new Error(`mount(): Wildcard must follow "/" in "${routePath2}".`);
  const prefixLength = getPathPrefixLength(c, pathPrefix, routePath2);
  const path = c.req.path.slice(prefixLength) || "/";
  if (prefixLength > c.req.path.length || path[0] !== "/" || /\/(?:\.|%2e){1,2}(?:\/|$)/i.test(path))
    throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawUrl = c.req.raw.url;
  if (/^[^/?#]*\/\/[^/?#\\]*[?#\\]/.test(rawUrl))
    throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawPathEnd = rawUrl.search(/[?#]/);
  const rawTrailingSlashes = countTrailingSlashes(rawPathEnd === -1 ? rawUrl : rawUrl.slice(0, rawPathEnd));
  if (rawTrailingSlashes > 1 && countTrailingSlashes(c.req.path) === rawTrailingSlashes - 1)
    throw new HTTPException(400, { message: "Invalid mounted path" });
  const url = new URL(rawUrl);
  url.pathname = path.replace(/[\\\t\n\r]/g, encodeURIComponent);
  if (path.includes("%")) {
    let decoded;
    try {
      decoded = decodeURI(path);
    } catch {
    }
    if (decoded === void 0) {
      if (tryDecode(url.pathname, (value) => decodeURI(value.replace(/%25/g, "%2525"))) !== path)
        throw new HTTPException(400, { message: "Invalid mounted path" });
    }
  }
  return new Request(url, c.req.raw);
}, "createMountedRequest");

// node_modules/hono/dist/hono-base.js
var notFoundHandler = /* @__PURE__ */ __name((c) => {
  return c.text("404 Not Found", 404);
}, "notFoundHandler");
var errorHandler = /* @__PURE__ */ __name((err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
}, "errorHandler");
var Hono = /* @__PURE__ */ __name(class Hono2 {
  get;
  post;
  put;
  delete;
  options;
  patch;
  query;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    [...METHODS, "all"].forEach((method) => {
      this[method] = (args1, ...args) => {
        const methodName = method.toUpperCase();
        if (typeof args1 === "string")
          this.#path = args1;
        else
          this.#addRoute(methodName, this.#path, args1);
        args.forEach((handler) => {
          this.#addRoute(methodName, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          const methodName = m.toUpperCase();
          for (const handler of handlers)
            this.#addRoute(methodName, this.#path, handler);
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string")
        this.#path = arg1;
      else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute("ALL", this.#path, handler);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new Hono2({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  /**
  * `.route()` allows grouping other Hono instance in routes.
  *
  * @see {@link https://hono.dev/docs/api/routing#grouping}
  *
  * @param {string} path - base Path
  * @param {Hono} app - other Hono instance
  * @returns {Hono} routed Hono instance
  *
  * @example
  * ```ts
  * const app = new Hono()
  * const app2 = new Hono()
  *
  * app2.get("/user", (c) => c.text("user"))
  * app.route("/api", app2) // GET /api/user
  * ```
  */
  route(path, app2) {
    const subApp = this.basePath(path);
    app2.routes.map((r) => {
      let handler;
      if (app2.errorHandler === errorHandler)
        handler = r.handler;
      else {
        handler = /* @__PURE__ */ __name(async (c, next) => (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res, "handler");
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler, r.basePath);
    });
    return this;
  }
  /**
  * `.basePath()` allows base paths to be specified.
  *
  * @see {@link https://hono.dev/docs/api/routing#base-path}
  *
  * @param {string} path - base Path
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * const api = new Hono().basePath('/api')
  * ```
  */
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  /**
  * `.onError()` handles an error and returns a customized Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#error-handling}
  *
  * @param {ErrorHandler} handler - request Handler for error
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.onError((err, c) => {
  *   console.error(`${err}`)
  *   return c.text('Custom Error Message', 500)
  * })
  * ```
  */
  onError = (handler) => {
    this.errorHandler = handler;
    return this;
  };
  /**
  * `.notFound()` allows you to customize a Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#not-found}
  *
  * @param {NotFoundHandler} handler - request handler for not-found
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.notFound((c) => {
  *   return c.text('Custom 404 Message', 404)
  * })
  * ```
  */
  notFound = (handler) => {
    this.#notFoundHandler = handler;
    return this;
  };
  /**
  * `.mount()` allows you to mount applications built with other frameworks into your Hono application.
  *
  * @deprecated Use `mount()` from `hono/mount` instead. `.mount()` will be removed in v5.
  *
  * @see {@link https://hono.dev/docs/api/hono#mount}
  *
  * @param {string} path - base Path
  * @param {Function} applicationHandler - other Request Handler
  * @param {MountOptions} [options] - options of `.mount()`
  * @returns {Hono} mounted Hono instance
  * @throws {Error} If automatic request rewriting encounters duplicate path parameter names or an optional regular expression parameter.
  * @throws {HTTPException} With status 400 if automatic request rewriting cannot safely preserve the routed path.
  *
  * @example
  * ```ts
  * import { Router as IttyRouter } from 'itty-router'
  * import { Hono } from 'hono'
  * // Create itty-router application
  * const ittyRouter = IttyRouter()
  * // GET /itty-router/hello
  * ittyRouter.get('/hello', () => new Response('Hello from itty-router'))
  *
  * const app = new Hono()
  * app.mount('/itty-router', ittyRouter.handle)
  * ```
  *
  * @example
  * ```ts
  * const app = new Hono()
  * // Send the request to another application without modification.
  * app.mount('/app', anotherApp, {
  *   replaceRequest: (req) => req,
  * })
  * ```
  */
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function")
        optionHandler = options;
      else {
        optionHandler = options.optionHandler;
        if (options.replaceRequest === false)
          replaceRequest = /* @__PURE__ */ __name((request) => request, "replaceRequest");
        else
          replaceRequest = options.replaceRequest;
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options2 = optionHandler(c);
      return Array.isArray(options2) ? options2 : [options2];
    } : (c) => {
      let executionContext = void 0;
      try {
        executionContext = c.executionCtx;
      } catch {
      }
      return [c.env, executionContext];
    };
    const defaultReplaceRequest = /* @__PURE__ */ __name((c) => {
      const mountedRoutePath = routePath(c);
      return createMountedRequest(c, mountedRoutePath.replace(/\/?\*$/, ""), mountedRoutePath);
    }, "defaultReplaceRequest");
    const handler = /* @__PURE__ */ __name(async (c, next) => {
      const res = await applicationHandler(replaceRequest ? replaceRequest(c.req.raw) : defaultReplaceRequest(c), ...getOptions(c));
      if (res)
        return res;
      await next();
    }, "handler");
    this.#addRoute("ALL", /(?:^|\/)\*$/.test(path) ? path : mergePath(path, "*"), handler);
    return this;
  }
  #addRoute(method, path, handler, baseRoutePath) {
    path = mergePath(this._basePath, path);
    const r = {
      basePath: baseRoutePath !== void 0 ? mergePath(this._basePath, baseRoutePath) : this._basePath,
      path,
      method,
      handler
    };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error)
      return this.errorHandler(err, c);
    throw err;
  }
  #dispatch(request, executionCtx, env, method) {
    if (method === "HEAD")
      return (async () => {
        const res = await this.#dispatch(request, executionCtx, env, "GET");
        const headRes = new Response(null, res);
        res.body?.cancel().catch(() => {
        });
        return headRes;
      })();
    const path = this.getPath(request, { env });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then((resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context = await composed(c);
        if (!context.finalized)
          throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
        return context.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  /**
  * `.fetch()` will be entry point of your app.
  *
  * @see {@link https://hono.dev/docs/api/hono#fetch}
  *
  * @param {Request} request - request Object of request
  * @param {Env} env - env Object
  * @param {ExecutionContext} executionCtx - context of execution
  * @returns {Response | Promise<Response>} response of request
  *
  */
  fetch = (request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  };
  /**
  * `.request()` is a useful method for testing.
  * You can pass a URL or pathname to send a GET request.
  * app will return a Response object.
  * ```ts
  * test('GET /hello is ok', async () => {
  *   const res = await app.request('/hello')
  *   expect(res.status).toBe(200)
  * })
  * ```
  * @see https://hono.dev/docs/api/hono#request
  */
  request = (input, requestInit, Env, executionCtx) => {
    if (input instanceof Request)
      return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    input = input.toString();
    return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
  };
  /**
  * `.fire()` automatically adds a global fetch event listener.
  * This can be useful for environments that adhere to the Service Worker API, such as non-ES module Cloudflare Workers.
  * @deprecated
  * Use `fire` from `hono/service-worker` instead.
  * ```ts
  * import { Hono } from 'hono'
  * import { fire } from 'hono/service-worker'
  *
  * const app = new Hono()
  * // ...
  * fire(app)
  * ```
  * @see https://hono.dev/docs/api/hono#fire
  * @see https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
  * @see https://developers.cloudflare.com/workers/reference/migrate-to-module-workers/
  */
  fire = () => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  };
}, "Hono");

// node_modules/hono/dist/router/utils.js
var createNullObject = /* @__PURE__ */ __name(() => /* @__PURE__ */ Object.create(null), "createNullObject");

// node_modules/hono/dist/router/reg-exp-router/matcher.js
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match2 = /* @__PURE__ */ __name((method2, path2) => {
    const matcher = matchers[method2] || matchers["ALL"];
    const staticMatch = matcher[2][path2];
    if (staticMatch)
      return staticMatch;
    const match3 = path2.match(matcher[0]);
    if (!match3)
      return [[], emptyParam];
    const index = match3.indexOf("", 1);
    return [matcher[1][index], match3];
  }, "match");
  this.match = match2;
  return match2(method, path);
}
__name(match, "match");

// node_modules/hono/dist/router/reg-exp-router/node.js
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = "[^]*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/[^]*)";
var PATH_ERROR = Symbol();
var regExpMetaChars = /* @__PURE__ */ new Set(".\\+*[^]$()");
function compareKey(a, b) {
  if (a.length === 1)
    return b.length === 1 ? a < b ? -1 : 1 : -1;
  if (b.length === 1)
    return 1;
  if (a === "[^]*" || a === "(?:|/[^]*)")
    return b === "[^]*" ? -1 : 1;
  else if (b === "[^]*" || b === "(?:|/[^]*)")
    return -1;
  if (a === "[^/]+")
    return 1;
  else if (b === "[^/]+")
    return -1;
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
__name(compareKey, "compareKey");
var Node = /* @__PURE__ */ __name(class Node2 {
  #index;
  #varIndex;
  #children = createNullObject();
  insert(tokens, index, paramMap, context, keys) {
    let node = this;
    for (let i = 0, len = tokens.length; i < len; i++) {
      const token = tokens[i];
      const pattern = token.length === 1 ? token === "*" ? i === len - 1 ? [
        "",
        "",
        ONLY_WILDCARD_REG_EXP_STR
      ] : [
        "",
        "",
        LABEL_REG_EXP_STR
      ] : null : token === "/*" ? [
        "",
        "",
        TAIL_WILDCARD_REG_EXP_STR
      ] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
      let nextNode;
      if (pattern) {
        const name = pattern[1];
        let regexpStr = pattern[2] || "[^/]+";
        if (name && pattern[2]) {
          if (new RegExp(regexpStr).test(""))
            throw PATH_ERROR;
          regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
          if (/\((?!\?:)/.test(regexpStr))
            throw PATH_ERROR;
          if (regexpStr.length === 1 && regExpMetaChars.has(regexpStr))
            throw PATH_ERROR;
        }
        keys.push(regexpStr);
        nextNode = node.#children[regexpStr];
        if (!nextNode) {
          if (regexpStr !== "[^]*" && regexpStr !== "(?:|/[^]*)") {
            for (const k in node.#children)
              if ((regexpStr.length > 1 || k.length > 1) && k !== "[^]*" && k !== "(?:|/[^]*)")
                throw PATH_ERROR;
          }
          nextNode = node.#children[regexpStr] = new Node2();
        }
        if (name !== "") {
          nextNode.#varIndex ??= context.varIndex++;
          paramMap.push([name, nextNode.#varIndex]);
        }
      } else {
        keys.push(token);
        nextNode = node.#children[token];
        if (!nextNode) {
          for (const k in node.#children)
            if (k.length > 1 && k !== "[^]*" && k !== "(?:|/[^]*)")
              throw PATH_ERROR;
          nextNode = node.#children[token] = new Node2();
        }
      }
      node = nextNode;
    }
    if (node.#index !== void 0)
      throw PATH_ERROR;
    node.#index = index;
  }
  buildRegExpStr() {
    const strList = Object.keys(this.#children).sort(compareKey).map((k) => {
      const c = this.#children[k];
      const childStr = c.buildRegExpStr();
      return childStr === "" ? "" : (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + childStr;
    }).filter(Boolean);
    if (typeof this.#index === "number" && this.#index !== -1)
      strList.unshift(`#${this.#index}`);
    if (strList.length === 0)
      return "";
    if (strList.length === 1)
      return strList[0];
    return "(?:" + strList.join("|") + ")";
  }
}, "Node");

// node_modules/hono/dist/router/reg-exp-router/trie.js
var Trie = /* @__PURE__ */ __name(class {
  #context = { varIndex: 0 };
  #root = new Node();
  #index = 0;
  paths = createNullObject();
  insert(path, isStatic) {
    const keys = [];
    if (isStatic) {
      this.#root.insert(path.split(""), -1, [], this.#context, keys);
      this.paths[path] = [
        -1,
        [],
        keys
      ];
      return;
    }
    const paramAssoc = [];
    const groups = [];
    let markedPath = path;
    for (let i = 0; ; ) {
      let replaced = false;
      markedPath = markedPath.replace(/\{(?:\{[\d,]+\}|[^}])+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced)
        break;
    }
    const tokens = markedPath.match(/(?::[^\/]+)|(?:\/\*$)|./gs) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--)
        if (tokens[j].indexOf(mark) !== -1) {
          tokens[j] = tokens[j].replace(mark, groups[i][1]);
          break;
        }
    }
    this.#root.insert(tokens, this.#index, paramAssoc, this.#context, keys);
    this.paths[path] = [
      this.#index++,
      paramAssoc,
      keys
    ];
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "")
      return [
        /^$/,
        [],
        []
      ];
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [
      new RegExp(`^${regexp}`),
      indexReplacementMap,
      paramReplacementMap
    ];
  }
}, "Trie");

// node_modules/hono/dist/router/reg-exp-router/router.js
function endsWithWildcard(keys) {
  const tail = keys[keys.length - 1];
  return tail === "[^]*" || tail === "(?:|/[^]*)";
}
__name(endsWithWildcard, "endsWithWildcard");
function covers(wildcard, target) {
  const last = wildcard.length - 1;
  for (let i = 0; i < last; i++)
    if (wildcard[i] !== target[i])
      return false;
  return wildcard[last] === "[^]*" || target.length === last || target[last] === "/";
}
__name(covers, "covers");
var RegExpRouter = /* @__PURE__ */ __name(class {
  name = "RegExpRouter";
  #handlers;
  #tries;
  constructor() {
    this.#handlers = { ["ALL"]: [] };
    this.#tries = { ["ALL"]: new Trie() };
  }
  #insertPath(method, path) {
    try {
      this.#tries[method].insert(path, !/\*|\/:/.test(path));
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
  }
  add(method, path, handler) {
    const handlers = this.#handlers;
    if (!handlers)
      throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    const tries = this.#tries;
    if (!handlers[method]) {
      tries[method] = new Trie();
      handlers[method] = [...handlers["ALL"]];
      for (const p in tries["ALL"].paths)
        this.#insertPath(method, p);
    }
    if (path === "/*")
      path = "*";
    const methods = method === "ALL" ? Object.keys(handlers) : [method];
    const paths = checkOptionalParameter(path) || [path];
    for (const path2 of paths)
      for (const m of methods) {
        if (!tries[m].paths[path2])
          this.#insertPath(m, path2);
        handlers[m].push([handler, path2]);
      }
  }
  match = match;
  buildAllMatchers() {
    const matchers = createNullObject();
    for (const method of Object.keys(this.#handlers))
      matchers[method] = this.#buildMatcher(method);
    this.#handlers = this.#tries = void 0;
    return matchers;
  }
  #buildMatcher(method) {
    const handlers = this.#handlers[method];
    const trie = this.#tries[method];
    const staticMap = createNullObject();
    const handlerData = [];
    const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
    const own = createNullObject();
    const entries = handlers.map(([h, p], i) => {
      (own[p] ??= []).push(i);
      return [h, trie.paths[p][1].reduceRight((map, [key, varIndex]) => {
        map[key] = paramReplacementMap[varIndex];
        return map;
      }, createNullObject())];
    });
    const wildcards = Object.keys(own).filter((p) => endsWithWildcard(trie.paths[p][2]));
    for (const path in trie.paths) {
      const [index, , keys] = trie.paths[path];
      const indexes = [...own[path]];
      for (const p of wildcards)
        if (p !== path && covers(trie.paths[p][2], keys))
          indexes.push(...own[p]);
      const data = indexes.sort((a, b) => a - b).map((i) => entries[i]);
      if (index === -1) {
        const last = Math.max(-1, ...data.flatMap(([, map]) => Object.values(map)));
        staticMap[path] = [data, last === -1 ? emptyParam : path.match(regexp).slice(0, last + 1)];
      } else
        handlerData[index] = data;
    }
    return [
      regexp,
      indexReplacementMap.map((i) => handlerData[i]),
      staticMap
    ];
  }
}, "RegExpRouter");

// node_modules/hono/dist/router/smart-router/router.js
var SmartRouter = /* @__PURE__ */ __name(class {
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes)
      throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    this.#routes.push([
      method,
      path,
      handler
    ]);
  }
  match(method, path) {
    if (!this.#routes)
      throw new Error("Fatal error");
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++)
          router.add(...routes[i2]);
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError)
          continue;
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len)
      throw new Error("Fatal error");
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1)
      throw new Error("No active router has been determined yet.");
    return this.#routers[0];
  }
}, "SmartRouter");

// node_modules/hono/dist/router/trie-router/node.js
var emptyParams = createNullObject();
var order = 0;
var Node3 = /* @__PURE__ */ __name(class Node4 {
  #methods = [];
  #children = createNullObject();
  #patterns = [];
  #pattern;
  #params = emptyParams;
  insert(method, path, handler) {
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = /* @__PURE__ */ new Set();
    let i = 0;
    for (const p of parts) {
      const nextP = parts[++i];
      const pattern = getPattern(p, nextP) || (nextP === void 0 && p && p.indexOf("*") === p.length - 1 ? p : null);
      const isParam = Array.isArray(pattern);
      const key = isParam ? pattern[0] : pattern || p;
      const child = curNode.#children[key] ||= new Node4();
      if (pattern && !child.#pattern) {
        child.#pattern = pattern;
        curNode.#patterns.push(child);
      }
      curNode = child;
      if (isParam)
        possibleKeys.add(pattern[1]);
    }
    const methodMap = createNullObject();
    methodMap[method] = {
      handler,
      possibleKeys: [...possibleKeys],
      score: ++order
    };
    curNode.#methods.push(methodMap);
  }
  #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m["ALL"];
      if (handlerSet) {
        handlerSet.params = createNullObject();
        handlerSets.push(handlerSet);
        for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
          const key = handlerSet.possibleKeys[i2];
          handlerSet.params[key] = params?.[key] && !i2 ? params[key] : nodeParams[key] ?? params?.[key];
        }
      }
    }
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    let curNodes = [this];
    const parts = splitPath(path);
    const curNodesQueue = [];
    const len = parts.length;
    let partOffsets = null;
    for (let i = 0; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"])
              this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
            this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
          } else
            tempNodes.push(nextNode);
        }
        for (const child of node.#patterns) {
          const pattern = child.#pattern;
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (typeof pattern === "string") {
            if (pattern === "*" || part.startsWith(pattern.slice(0, -1))) {
              this.#pushHandlerSets(handlerSets, child, method, node.#params);
              if (pattern === "*" && part !== "") {
                child.#params = params;
                tempNodes.push(child);
              }
            }
            continue;
          }
          const [, name, matcher] = pattern;
          if (!part && matcher === true)
            continue;
          if (matcher !== true) {
            if (!partOffsets) {
              partOffsets = [];
              let offset = path[0] === "/" ? 1 : 0;
              for (let p = 0; p < len; p++) {
                partOffsets[p] = offset;
                offset += parts[p].length + 1;
              }
            }
            const restPathString = path.slice(partOffsets[i]);
            const m = matcher.exec(restPathString);
            if (m) {
              if (!Object.hasOwn(params, name))
                params[name] = m[0];
              this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
              if (m[0].length === restPathString.length && child.#children["*"])
                this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params, params);
              for (const _ in child.#children) {
                child.#params = params;
                const componentCount = m[0].match(/\//g)?.length ?? 0;
                (curNodesQueue[componentCount] ||= []).push(child);
                break;
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            if (!Object.hasOwn(params, name))
              params[name] = part;
            if (isLast) {
              this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
              if (child.#children["*"])
                this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      const shifted = curNodesQueue.shift();
      curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
    }
    if (handlerSets[1])
      handlerSets.sort((a, b) => {
        return a.score - b.score;
      });
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
}, "Node");

// node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = /* @__PURE__ */ __name(class {
  name = "TrieRouter";
  #node = new Node3();
  add(method, path, handler) {
    for (const result of checkOptionalParameter(path) || [path])
      this.#node.insert(method, result, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
}, "TrieRouter");

// node_modules/hono/dist/hono.js
var Hono3 = /* @__PURE__ */ __name(class extends Hono {
  /**
  * Creates an instance of the Hono class.
  *
  * @param options - Optional configuration options for the Hono instance.
  */
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({ routers: [new RegExpRouter(), new TrieRouter()] });
  }
}, "Hono");

// src/seo/engine.ts
var CATEGORIES = [
  { slug: "adult", name: "Adult 18+", keywords: ["adult", "18+", "hot", "nsfw", "sexy", "xxx", "porn", "erotic", "nude", "nudes", "hot video", "adult video", "18 plus", "\u{1F51E}"], intro: "Best adult Telegram channels and hot Telegram channel links for adults 18+ only. Browse the adult Telegram channels list, check subscriber counts and join with the official link." },
  { slug: "entertainment", name: "Entertainment", keywords: ["entertainment", "fun", "memes", "meme", "comedy", "viral", "funny", "jokes", "movies", "movie", "series", "music", "songs", "celebrity"], intro: "The best entertainment Telegram channels for memes, comedy, movies, music and viral content, updated automatically as new channels join the directory." },
  { slug: "videos-media", name: "Videos & Media", keywords: ["video", "videos", "media", "clips", "reels", "shorts", "watch", "stream", "photos", "wallpaper", "anime", "drama"], intro: "Telegram channels sharing videos, clips, reels and media every day. Browse the most-subscribed video and media channels and join with one tap." },
  { slug: "crypto-trading", name: "Crypto & Trading", keywords: ["crypto", "bitcoin", "btc", "ethereum", "trading", "signals", "forex", "binance", "airdrop", "token", "defi", "nft", "pump", "solana"], intro: "Crypto and trading Telegram channels covering Bitcoin, altcoins, signals, airdrops and market analysis from active communities." },
  { slug: "tech-ai", name: "Tech & AI", keywords: ["tech", "technology", "ai", "artificial intelligence", "chatgpt", "software", "apps", "android", "iphone", "programming", "coding", "developer", "gadgets"], intro: "Technology and AI Telegram channels with the latest tools, apps, software news and artificial intelligence updates." },
  { slug: "news-updates", name: "News & Updates", keywords: ["news", "breaking", "updates", "daily", "headlines", "politics", "sports news", "weather", "live update"], intro: "Stay informed with news and updates Telegram channels posting breaking headlines and daily briefings in real time." },
  { slug: "deals-offers", name: "Deals & Offers", keywords: ["deals", "offer", "offers", "discount", "sale", "coupon", "free", "loot", "shopping", "price drop", "giveaway"], intro: "Deals and offers Telegram channels sharing discounts, coupons, price drops and giveaways before they expire." },
  { slug: "gaming", name: "Gaming", keywords: ["gaming", "game", "games", "pubg", "free fire", "minecraft", "roblox", "esports", "gamer", "play"], intro: "Gaming Telegram channels for esports, game updates, tips and communities around the titles you play." },
  { slug: "education", name: "Education", keywords: ["education", "study", "exam", "course", "learn", "english", "books", "pdf", "school", "university", "jobs", "career", "gk"], intro: "Education Telegram channels with study material, exam preparation, courses, books and career updates." },
  { slug: "lifestyle", name: "Lifestyle", keywords: ["lifestyle", "fashion", "beauty", "health", "fitness", "food", "travel", "quotes", "motivation", "love", "poetry"], intro: "Lifestyle Telegram channels covering fashion, fitness, food, travel, quotes and everyday inspiration." },
  { slug: "community", name: "Community", keywords: ["community", "group", "chat", "friends", "social", "meet", "local", "city"], intro: "Community Telegram channels where people connect around shared interests, cities and social topics." }
];
function categoryBySlug(slug) {
  return CATEGORIES.find((c) => c.slug === slug) ?? CATEGORIES[CATEGORIES.length - 1];
}
__name(categoryBySlug, "categoryBySlug");
function slugify(input) {
  return input.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "channel";
}
__name(slugify, "slugify");
function normalizeTagSlug(tag) {
  return tag.replace(/-20\d\d$/, "");
}
__name(normalizeTagSlug, "normalizeTagSlug");
function channelSlug(username, chatId) {
  if (username)
    return slugify(username);
  return `c-${Math.abs(chatId)}`;
}
__name(channelSlug, "channelSlug");
function categorize(title, username, description) {
  const haystack = ` ${title} ${username ?? ""} ${description} `.toLowerCase();
  let best = "community";
  let bestScore = 0;
  for (const cat of CATEGORIES) {
    let score = 0;
    for (const kw of cat.keywords) {
      const re = new RegExp(`(?<![a-z0-9])${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`);
      if (re.test(haystack))
        score += kw.includes(" ") ? 3 : kw.length <= 3 ? 1 : 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = cat.slug;
    }
  }
  return best;
}
__name(categorize, "categorize");
var NICHE_TERMS = {
  entertainment: "entertainment",
  "videos-media": "video",
  "crypto-trading": "crypto",
  "tech-ai": "ai tools",
  "news-updates": "news",
  "deals-offers": "deals",
  gaming: "gaming",
  education: "education",
  lifestyle: "lifestyle",
  community: "community"
};
var BLOCKED_TAG_TERMS = ["leak", "leaks", "leaked", "onlyfans", "teen", "teens", "mega", "desi"];
var STOPWORDS = /* @__PURE__ */ new Set(["the", "and", "for", "with", "official", "channel", "telegram", "join", "daily", "best", "free", "new", "all", "you", "your", "this", "that", "from", "https", "t.me"]);
function extractKeywords(title, username, description, category) {
  const cat = categoryBySlug(category);
  const words = `${title} ${description}`.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !BLOCKED_TAG_TERMS.includes(w) && !/^20\d\d$/.test(w));
  const freq = /* @__PURE__ */ new Map();
  for (const w of words)
    freq.set(w, (freq.get(w) ?? 0) + 1);
  const topWords = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w]) => w);
  const phrases = [];
  const cleanTitle = title.replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\b20\d\d\b/g, "").replace(/\s+/g, " ").trim();
  if (cleanTitle) {
    phrases.push(`join ${cleanTitle} telegram channel`);
    phrases.push(`${cleanTitle} telegram`);
  }
  if (username) {
    phrases.push(`${username} telegram link`);
    phrases.push(`official ${cleanTitle || username} t.me`);
  }
  const niche = NICHE_TERMS[category] ?? cat.name.toLowerCase().replace(/ & /g, " ");
  if (category === "adult") {
    phrases.push(
      "adult telegram channel",
      "hot telegram channel",
      "best adult telegram channels",
      "best hot telegram channels",
      "18+ telegram channel link",
      "hot telegram group link",
      "adult telegram group",
      "telegram adult channels list",
      "join adult telegram channel",
      "adult telegram channel link"
    );
  } else {
    phrases.push(
      `best ${niche} telegram channels`,
      `${niche} telegram channel`,
      `${niche} telegram channel link`,
      `join ${niche} telegram channel`,
      `${niche} telegram group link`,
      `top ${niche} telegram channels`
    );
  }
  for (const w of topWords)
    phrases.push(`${w} telegram channel`);
  const seen = /* @__PURE__ */ new Set();
  const tags = [];
  for (const p of phrases) {
    if (BLOCKED_TAG_TERMS.some((t) => new RegExp(`(?<![a-z0-9])${t}(?![a-z0-9])`).test(p.toLowerCase())))
      continue;
    const s = slugify(p);
    if (s && !seen.has(s)) {
      seen.add(s);
      tags.push(s);
    }
    if (tags.length >= 12)
      break;
  }
  return tags.slice(0, Math.max(8, Math.min(12, tags.length)));
}
__name(extractKeywords, "extractKeywords");
function tagLabel(tagSlug) {
  return tagSlug.split("-").map((w) => w === "t" ? "t" : w).join(" ").replace(/\b\w/g, (c) => c.toUpperCase()).replace(/T\.me/i, "t.me");
}
__name(tagLabel, "tagLabel");
function formatCount(n) {
  if (n >= 1e6)
    return `${trimZero(n / 1e6)}M`;
  if (n >= 1e3)
    return `${trimZero(n / 1e3)}K`;
  return String(n);
}
__name(formatCount, "formatCount");
function trimZero(v) {
  return v.toFixed(1).replace(/\.0$/, "");
}
__name(trimZero, "trimZero");
function clamp(text, max) {
  if (text.length <= max)
    return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim() + "\u2026";
}
__name(clamp, "clamp");
function channelSeo(input) {
  const cat = categoryBySlug(input.category);
  const isAdult = input.isAdult ?? input.category === "adult";
  const handle = input.username ? `@${input.username}` : "private channel";
  const members = formatCount(input.member_count);
  const membersExact = input.member_count.toLocaleString("en-US");
  const bio = input.description.trim();
  const rank = input.rank && input.rank > 0 ? input.rank : null;
  const total = input.categoryTotal && input.categoryTotal > 0 ? input.categoryTotal : null;
  const rankText = rank ? `#${rank}${total ? ` of ${total.toLocaleString("en-US")}` : ""}` : null;
  const title = input.username ? `${input.title} (@${input.username})${isAdult ? " 18+" : ""} Telegram Channel \u2014 Stats & Rank | ${input.siteName}` : `${input.title}${isAdult ? " 18+" : ""} Telegram Channel \u2014 Stats & Rank | ${input.siteName}`;
  const h1 = input.username ? `${input.title} (@${input.username})` : input.title;
  let description = `${input.title} (${handle}) has ${membersExact} subscribers${rankText ? `, ranked ${rankText} in ${cat.name}` : ` in ${cat.name}`} on ${input.siteName}. See stats, rank${isAdult ? " and the official 18+ join link" : ", recent posts and the official join link"}.`;
  if (description.length < 140) {
    description += isAdult ? " Adults 18+ only; verify your age and local laws before joining this channel." : " Join free on Telegram and never miss a new post from this channel.";
  }
  if (description.length > 155) {
    description = `${input.title} (${handle}): ${membersExact} subscribers${rankText ? `, ranked ${rankText} in ${cat.name}` : ` in ${cat.name}`}. Stats, rank${isAdult ? " and official 18+ join link" : ", recent posts and official join link"} on ${input.siteName}.`;
  }
  if (description.length < 140)
    description += " Join free on Telegram today.";
  if (description.length > 155)
    description = clamp(description, 155);
  if (description.length < 140)
    description = clamp(description + " Updated automatically as the channel posts and its subscriber count changes over time.", 155);
  const verifiedText = input.lastVerifiedAt ? ` Last verified on ${input.lastVerifiedAt}.` : "";
  const localeText = [
    input.countryName ? `listed for a ${input.countryName} audience` : "",
    input.lang && input.lang !== "en" ? `posting in ${input.lang}` : input.lang === "en" ? "posting in English" : ""
  ].filter(Boolean).join(", ");
  const postText = !isAdult && input.postsLast7d != null ? ` It published ${input.postsLast7d} post${input.postsLast7d === 1 ? "" : "s"} in the last 7 days${input.lastPostAt ? `, most recently on ${input.lastPostAt}` : ""}.` : "";
  const summary = `${input.title} (${handle}) is a ${cat.name} Telegram channel with ${membersExact} subscribers (${members})${rankText ? `, ranked ${rankText} in the ${cat.name} category by subscriber count` : ""} on ${input.siteName}${localeText ? `, ${localeText}` : ""}.${postText}${verifiedText}` + (isAdult ? " This is an adult channel for users aged 18 and over." : "");
  const adultNote = isAdult ? " This is an adult Telegram channel for users aged 18 and over; if you searched for a hot Telegram channel or an 18+ Telegram channel link, verify your age and local laws before joining." : "";
  const about = [
    `${input.title} is a Telegram channel listed in the ${cat.name} category on ${input.siteName}, the automatic Telegram channels directory. ${bio ? `The channel describes itself as: \u201C${bio}\u201D ` : ""}With ${membersExact} subscribers (${members}) at the last verification, it is one of the active ${cat.name.toLowerCase()} channels that Telegram users follow for regular updates delivered straight to their phone, without algorithms deciding what they see.${adultNote}`,
    `Unlike social media feeds, a Telegram channel like ${input.title} sends every post directly to its subscribers, so joining means you never miss an update. ${input.username ? `The channel is public and reachable at t.me/${input.username}, which also makes it easy to share with friends or embed in other communities. ` : "This is a private channel, so access works through its official invite link. "}Our directory verifies the channel automatically through the ${input.siteName} bot: when the bot is added as an administrator, the channel title, description, avatar and subscriber count are synced in seconds and refreshed as new posts appear.`,
    `If you are looking for the best ${cat.name.toLowerCase()} Telegram channels, ${input.title} is worth adding to your list. Subscribers typically join channels in this category for timely posts, a focused topic, and a community that shares the same interest. Before joining, check the live stats above \u2014 subscriber count, category, username and last verified date \u2014 then tap the Open in Telegram button to open the official link. Joining is always free, you can mute notifications at any time, and leaving takes two taps inside Telegram.`,
    `Channel owners: listing on ${input.siteName} is automatic and free. Add the directory bot as an administrator to your channel and your page \u2014 with SEO title, description, keywords, structured data and sitemap entry \u2014 is generated instantly, helping new subscribers discover you on Google, Bing and other search engines.`
  ];
  const faqs = [
    {
      q: `How many subscribers does ${input.title} have?`,
      a: `${input.title} (${handle}) has ${membersExact} subscribers (${members})${rankText ? ` and ranks ${rankText} in the ${cat.name} category` : ""} on ${input.siteName}${input.lastVerifiedAt ? `, last verified on ${input.lastVerifiedAt}` : ""}. The count refreshes automatically as the channel is re-verified.`
    },
    {
      q: `What category is ${input.title} in?`,
      a: `${input.title} is classified under ${cat.name} on ${input.siteName}${localeText ? `, ${localeText}` : ""}. Browse the ${cat.name} category page to discover related Telegram channels ranked by subscriber count.`
    },
    isAdult ? {
      q: `Is ${input.title} an 18+ channel, and how do I join?`,
      a: `Yes \u2014 ${input.title} is listed as an adult 18+ channel. Tap \u201COpen in Telegram\u201D on this page to open the official link${input.username ? ` (t.me/${input.username})` : ""}, verify you are 18 or over and that adult content is legal where you live, then press Join.`
    } : {
      q: `How often does ${input.title} post on Telegram?`,
      a: input.postsLast7d != null ? `${input.title} published ${input.postsLast7d} post${input.postsLast7d === 1 ? "" : "s"} in the last 7 days${input.lastPostAt ? `, with the most recent post on ${input.lastPostAt}` : ""}. Recent posts are shown on this page, and joining on Telegram delivers every new post instantly.` : `${input.title} posts directly to its Telegram subscribers. Tap \u201COpen in Telegram\u201D on this page to open the official link${input.username ? ` (t.me/${input.username})` : ""} and press Join to receive every new post instantly.`
    }
  ];
  return { title, description, h1, summary, about, faqs };
}
__name(channelSeo, "channelSeo");

// src/db.ts
var aggCache = /* @__PURE__ */ new WeakMap();
var AGG_TTL_MS = 6e4;
async function cachedAgg(db, key, load) {
  let perDb = aggCache.get(db);
  if (!perDb) {
    perDb = /* @__PURE__ */ new Map();
    aggCache.set(db, perDb);
  }
  const hit = perDb.get(key);
  if (hit && Date.now() - hit.at < AGG_TTL_MS) {
    const v = hit.value;
    return v instanceof Map ? new Map(v) : v;
  }
  const value = await load();
  perDb.set(key, { at: Date.now(), value: value instanceof Map ? new Map(value) : value });
  return value;
}
__name(cachedAgg, "cachedAgg");
function invalidateAggCache(db) {
  aggCache.delete(db);
}
__name(invalidateAggCache, "invalidateAggCache");
var COLS = "id, chat_id, username, slug, title, description, invite_link, member_count, photo_file_id, category, tags, status, clicks, last_active_at, last_refreshed_at, is_nsfw, verified, lang, last_verified_at, country_code, posts_synced_at, added_by_tg_id, created_at, updated_at";
async function upsertChannel(db, input, nowIso) {
  const isNsfw = input.is_nsfw ?? (input.category === "adult" ? 1 : 0);
  const existing = await getChannelByChatId(db, input.chat_id) ?? await getChannelBySlug(db, input.slug);
  if (existing) {
    await db.prepare(
      `UPDATE channels SET chat_id = ?, username = ?, slug = ?, title = ?, description = ?,
           invite_link = COALESCE(?, invite_link), member_count = ?,
           photo_file_id = COALESCE(?, photo_file_id), category = ?, tags = ?, status = ?,
           last_active_at = ?, last_refreshed_at = ?, is_nsfw = ?, verified = ?, lang = ?,
           last_verified_at = ?, country_code = COALESCE(?, country_code), added_by_tg_id = COALESCE(?, added_by_tg_id), updated_at = ?
         WHERE id = ?`
    ).bind(
      input.chat_id,
      input.username,
      input.slug,
      input.title,
      input.description,
      input.invite_link,
      input.member_count,
      input.photo_file_id,
      input.category,
      JSON.stringify(input.tags),
      input.status,
      nowIso,
      nowIso,
      isNsfw,
      input.verified ?? 1,
      input.lang ?? "en",
      input.last_verified_at ?? nowIso,
      input.country_code ?? null,
      input.added_by_tg_id ?? null,
      nowIso,
      existing.id
    ).run();
  } else {
    await db.prepare(
      `INSERT INTO channels (chat_id, username, slug, title, description, invite_link, member_count, photo_file_id, category, tags, status, clicks, last_active_at, last_refreshed_at, is_nsfw, verified, lang, last_verified_at, country_code, added_by_tg_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      input.chat_id,
      input.username,
      input.slug,
      input.title,
      input.description,
      input.invite_link,
      input.member_count,
      input.photo_file_id,
      input.category,
      JSON.stringify(input.tags),
      input.status,
      nowIso,
      nowIso,
      isNsfw,
      input.verified ?? 1,
      input.lang ?? "en",
      input.last_verified_at ?? nowIso,
      input.country_code ?? null,
      input.added_by_tg_id ?? null,
      nowIso,
      nowIso
    ).run();
  }
  invalidateAggCache(db);
  const row = await getChannelByChatId(db, input.chat_id);
  if (!row)
    throw new Error("upsert failed");
  return row;
}
__name(upsertChannel, "upsertChannel");
var SEED_PLACEHOLDER_BASE = -9e11;
var SEED_BATCH_CHUNK = 50;
var SEED_IN_CHUNK = 90;
async function seedChannelsBatch(db, inputs, nowIso) {
  if (inputs.length === 0)
    return { inserted: 0, updated: 0 };
  const slugs = [...new Set(inputs.map((i) => i.username.toLowerCase()))];
  const existingBySlug = /* @__PURE__ */ new Map();
  for (let i = 0; i < slugs.length; i += SEED_IN_CHUNK) {
    const chunk = slugs.slice(i, i + SEED_IN_CHUNK);
    const { results } = await db.prepare(`SELECT id, slug, lang FROM channels WHERE slug IN (${chunk.map(() => "?").join(",")})`).bind(...chunk).all();
    for (const r of results)
      existingBySlug.set(r.slug, { id: r.id, lang: r.lang });
  }
  const { results: placeholderRows } = await db.prepare(`SELECT chat_id FROM channels WHERE chat_id <= ?`).bind(SEED_PLACEHOLDER_BASE).all();
  const usedChatIds = new Set(placeholderRows.map((r) => r.chat_id));
  let nextPlaceholder = SEED_PLACEHOLDER_BASE;
  const allocPlaceholder = /* @__PURE__ */ __name(() => {
    while (usedChatIds.has(nextPlaceholder))
      nextPlaceholder -= 1;
    const id = nextPlaceholder;
    usedChatIds.add(id);
    nextPlaceholder -= 1;
    return id;
  }, "allocPlaceholder");
  const statements = [];
  const seenInPayload = /* @__PURE__ */ new Set();
  let inserted = 0;
  let updated = 0;
  for (const input of inputs) {
    const slug = input.username.toLowerCase();
    const isNsfw = input.category === "adult" ? 1 : 0;
    const existing = existingBySlug.get(slug);
    if (existing || seenInPayload.has(slug)) {
      statements.push(
        db.prepare(
          `UPDATE channels SET username = ?, title = ?, description = ?, member_count = ?,
               category = ?, tags = ?, status = 'active', is_nsfw = ?, verified = 1,
               lang = ?, country_code = COALESCE(?, country_code), last_verified_at = ?, last_refreshed_at = ?, updated_at = ?
             WHERE slug = ?`
        ).bind(
          input.username,
          input.title,
          input.description,
          input.member_count,
          input.category,
          JSON.stringify(input.tags),
          isNsfw,
          input.lang ?? existing?.lang ?? "en",
          input.country_code ?? null,
          nowIso,
          nowIso,
          nowIso,
          slug
        )
      );
      updated++;
    } else {
      statements.push(
        db.prepare(
          `INSERT INTO channels (chat_id, username, slug, title, description, invite_link, member_count, photo_file_id, category, tags, status, clicks, last_active_at, last_refreshed_at, is_nsfw, verified, lang, last_verified_at, country_code, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?, 'active', 0, ?, ?, ?, 1, ?, ?, ?, ?, ?)`
        ).bind(
          allocPlaceholder(),
          input.username,
          slug,
          input.title,
          input.description,
          input.member_count,
          input.category,
          JSON.stringify(input.tags),
          nowIso,
          nowIso,
          isNsfw,
          input.lang ?? "en",
          nowIso,
          input.country_code ?? null,
          nowIso,
          nowIso
        )
      );
      inserted++;
    }
    seenInPayload.add(slug);
    statements.push(
      db.prepare(
        `INSERT INTO channel_snapshots (channel_id, slug, member_count, captured_at)
           VALUES ((SELECT id FROM channels WHERE slug = ?), ?, ?, ?)`
      ).bind(slug, slug, input.member_count, nowIso)
    );
  }
  for (let i = 0; i < statements.length; i += SEED_BATCH_CHUNK) {
    await db.batch(statements.slice(i, i + SEED_BATCH_CHUNK));
  }
  invalidateAggCache(db);
  return { inserted, updated };
}
__name(seedChannelsBatch, "seedChannelsBatch");
async function getChannelByChatId(db, chatId) {
  return db.prepare(`SELECT ${COLS} FROM channels WHERE chat_id = ?`).bind(chatId).first();
}
__name(getChannelByChatId, "getChannelByChatId");
async function getChannelBySlug(db, slug) {
  return db.prepare(`SELECT ${COLS} FROM channels WHERE slug = ?`).bind(slug).first();
}
__name(getChannelBySlug, "getChannelBySlug");
async function getChannelByUsername(db, username) {
  return db.prepare(`SELECT ${COLS} FROM channels WHERE lower(username) = lower(?)`).bind(username.replace(/^@/, "")).first();
}
__name(getChannelByUsername, "getChannelByUsername");
async function setChannelStatus(db, chatId, status, nowIso) {
  await db.prepare(`UPDATE channels SET status = ?, updated_at = ? WHERE chat_id = ?`).bind(status, nowIso, chatId).run();
}
__name(setChannelStatus, "setChannelStatus");
async function setChannelCategory(db, channelId, category, tags, nowIso) {
  await db.prepare(
    // Owner rule: adult keeps its real avatar; only adult posts are purged.
    `UPDATE channels SET category = ?, tags = ?, is_nsfw = ?, updated_at = ? WHERE id = ?`
  ).bind(category, JSON.stringify(tags), category === "adult" ? 1 : 0, nowIso, channelId).run();
  if (category === "adult") {
    await db.prepare(`DELETE FROM channel_posts WHERE channel_id = ?`).bind(channelId).run();
  }
}
__name(setChannelCategory, "setChannelCategory");
async function listAdminChannels(db) {
  const { results } = await db.prepare(
    `SELECT username, title, category, member_count AS members, status
       FROM channels ORDER BY status ASC, member_count DESC`
  ).all();
  return results;
}
__name(listAdminChannels, "listAdminChannels");
async function removeChannelsByUsernames(db, usernames, nowIso) {
  const removed = [];
  const notFound = [];
  let postsDeleted = 0;
  for (const raw2 of usernames) {
    const username = raw2.replace(/^@/, "").trim();
    const channel = await db.prepare(`SELECT id, username FROM channels WHERE lower(username) = lower(?) OR lower(slug) = lower(?)`).bind(username, username).first();
    if (!channel) {
      notFound.push(username);
      continue;
    }
    const del = await db.prepare(`DELETE FROM channel_posts WHERE channel_id = ?`).bind(channel.id).run();
    postsDeleted += Number(del.meta?.changes ?? 0);
    await db.prepare(`UPDATE channels SET status = 'inactive', updated_at = ? WHERE id = ?`).bind(nowIso, channel.id).run();
    removed.push(channel.username ?? username);
  }
  return { removed, not_found: notFound, posts_deleted: postsDeleted };
}
__name(removeChannelsByUsernames, "removeChannelsByUsernames");
async function touchChannelActivity(db, chatId, nowIso) {
  await db.prepare(`UPDATE channels SET last_active_at = ?, updated_at = ? WHERE chat_id = ?`).bind(nowIso, nowIso, chatId).run();
}
__name(touchChannelActivity, "touchChannelActivity");
async function incrementClicks(db, slug) {
  await db.prepare(`UPDATE channels SET clicks = clicks + 1 WHERE slug = ?`).bind(slug).run();
}
__name(incrementClicks, "incrementClicks");
async function listTrending(db, limit) {
  const { results } = await db.prepare(`SELECT ${COLS} FROM channels WHERE status = 'active' ORDER BY member_count DESC, clicks DESC LIMIT ?`).bind(limit).all();
  return results;
}
__name(listTrending, "listTrending");
async function listAllChannels(db, limit, offset) {
  const { results } = await db.prepare(`SELECT ${COLS} FROM channels WHERE status = 'active' ORDER BY lower(title) ASC, slug ASC LIMIT ? OFFSET ?`).bind(limit, offset).all();
  return results;
}
__name(listAllChannels, "listAllChannels");
async function listFastestGrowing(db, limit) {
  const cols = COLS.split(", ").map((col) => `c.${col}`).join(", ");
  const { results } = await db.prepare(
    `WITH ranked AS (
         SELECT channel_id, member_count, captured_at,
                ROW_NUMBER() OVER (PARTITION BY channel_id ORDER BY captured_at DESC, id DESC) AS rn,
                COUNT(*) OVER (PARTITION BY channel_id) AS snapshot_count
         FROM channel_snapshots WHERE channel_id IS NOT NULL
       ),
       growth AS (
         SELECT channel_id,
                MAX(CASE WHEN rn = 1 THEN member_count END) - MAX(CASE WHEN rn = 2 THEN member_count END) AS growth_delta,
                MAX(CASE WHEN rn = 2 THEN captured_at END) AS growth_since,
                MAX(CASE WHEN rn = 1 THEN captured_at END) AS growth_until,
                MAX(snapshot_count) AS snapshot_count
         FROM ranked WHERE rn <= 2 GROUP BY channel_id HAVING MAX(snapshot_count) >= 2
       )
       SELECT ${cols}, g.growth_delta, g.growth_since, g.growth_until, g.snapshot_count
       FROM channels c JOIN growth g ON g.channel_id = c.id
       WHERE c.status = 'active'
       ORDER BY g.growth_delta DESC, c.member_count DESC, c.clicks DESC
       LIMIT ?`
  ).bind(limit).all();
  return results;
}
__name(listFastestGrowing, "listFastestGrowing");
async function listNewest(db, limit) {
  const { results } = await db.prepare(`SELECT ${COLS} FROM channels WHERE status = 'active' ORDER BY created_at DESC, id DESC LIMIT ?`).bind(limit).all();
  return results;
}
__name(listNewest, "listNewest");
async function listByCategory(db, category, limit, offset) {
  const { results } = await db.prepare(
    `SELECT ${COLS} FROM channels WHERE status = 'active' AND category = ? ORDER BY member_count DESC LIMIT ? OFFSET ?`
  ).bind(category, limit, offset).all();
  return results;
}
__name(listByCategory, "listByCategory");
async function countByCategory(db, category) {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM channels WHERE status = 'active' AND category = ?`).bind(category).first();
  return row?.n ?? 0;
}
__name(countByCategory, "countByCategory");
async function listByTag(db, tag, limit, offset) {
  const { results } = await db.prepare(
    `SELECT ${COLS} FROM channels WHERE status = 'active' AND (tags LIKE ? OR tags LIKE ?) ORDER BY member_count DESC LIMIT ? OFFSET ?`
  ).bind(`%"${tag}"%`, `%"${tag}-20__"%`, limit, offset).all();
  return results;
}
__name(listByTag, "listByTag");
async function countByTag(db, tag) {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM channels WHERE status = 'active' AND (tags LIKE ? OR tags LIKE ?)`).bind(`%"${tag}"%`, `%"${tag}-20__"%`).first();
  return row?.n ?? 0;
}
__name(countByTag, "countByTag");
async function listRelated(db, category, excludeChatId, limit) {
  const { results } = await db.prepare(
    `SELECT ${COLS} FROM channels WHERE status = 'active' AND category = ? AND chat_id != ? ORDER BY member_count DESC LIMIT ?`
  ).bind(category, excludeChatId, limit).all();
  return results;
}
__name(listRelated, "listRelated");
async function searchChannels(db, query, limit) {
  const like = `%${query.replace(/[%_]/g, "")}%`;
  const { results } = await db.prepare(
    `SELECT ${COLS} FROM channels WHERE status = 'active'
       AND (title LIKE ? OR username LIKE ? OR description LIKE ? OR tags LIKE ?)
       ORDER BY member_count DESC LIMIT ?`
  ).bind(like, like, like, like, limit).all();
  return results;
}
__name(searchChannels, "searchChannels");
async function siteStatsUncached(db) {
  const row = await db.prepare(
    `SELECT COUNT(*) AS channels, COALESCE(SUM(member_count), 0) AS subscribers, COALESCE(SUM(clicks), 0) AS clicks
       FROM channels WHERE status = 'active'`
  ).first();
  return row ?? { channels: 0, subscribers: 0, clicks: 0 };
}
__name(siteStatsUncached, "siteStatsUncached");
async function categoryCountsUncached(db) {
  const { results } = await db.prepare(`SELECT category, COUNT(*) AS n FROM channels WHERE status = 'active' GROUP BY category`).all();
  return new Map(results.map((r) => [r.category, r.n]));
}
__name(categoryCountsUncached, "categoryCountsUncached");
async function sitemapChannels(db, limit, offset) {
  const { results } = await db.prepare(
    `SELECT c.slug AS slug,
              MAX(c.updated_at, COALESCE(p.last_post, c.updated_at)) AS updated_at
       FROM channels c
       LEFT JOIN (SELECT channel_id, MAX(published_at) AS last_post FROM channel_posts GROUP BY channel_id) p
         ON p.channel_id = c.id
       WHERE c.status = 'active' ORDER BY c.created_at ASC LIMIT ? OFFSET ?`
  ).bind(limit, offset).all();
  return results;
}
__name(sitemapChannels, "sitemapChannels");
async function countActiveUncached(db) {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM channels WHERE status = 'active'`).first();
  return row?.n ?? 0;
}
__name(countActiveUncached, "countActiveUncached");
async function maxChannelUpdatedAtUncached(db) {
  const row = await db.prepare(`SELECT MAX(updated_at) AS lastmod FROM channels WHERE status = 'active'`).first();
  return row?.lastmod ?? null;
}
__name(maxChannelUpdatedAtUncached, "maxChannelUpdatedAtUncached");
async function categoryLastmodsUncached(db) {
  const { results } = await db.prepare(
    `SELECT category, MAX(updated_at) AS lastmod FROM channels
       WHERE status = 'active' GROUP BY category`
  ).all();
  return new Map(
    results.filter((r) => r.lastmod).map((r) => [r.category, r.lastmod])
  );
}
__name(categoryLastmodsUncached, "categoryLastmodsUncached");
async function countryLastmodsUncached(db) {
  const { results } = await db.prepare(
    `SELECT lower(country_code) AS code, MAX(updated_at) AS lastmod FROM channels
       WHERE status = 'active' AND country_code IS NOT NULL AND country_code != ''
       GROUP BY lower(country_code)`
  ).all();
  return new Map(
    results.filter((r) => r.lastmod).map((r) => [r.code, r.lastmod])
  );
}
__name(countryLastmodsUncached, "countryLastmodsUncached");
async function tagSitemapStatsUncached(db) {
  const { results } = await db.prepare(`SELECT tags, updated_at FROM channels WHERE status = 'active'`).all();
  const stats = /* @__PURE__ */ new Map();
  for (const r of results) {
    try {
      for (const t of new Set(JSON.parse(r.tags).map(normalizeTagSlug))) {
        const cur = stats.get(t) ?? { count: 0, lastmod: null };
        cur.count += 1;
        if (r.updated_at && (!cur.lastmod || r.updated_at > cur.lastmod)) {
          cur.lastmod = r.updated_at;
        }
        stats.set(t, cur);
      }
    } catch {
    }
  }
  return stats;
}
__name(tagSitemapStatsUncached, "tagSitemapStatsUncached");
async function categoryRank(db, channel) {
  const row = await db.prepare(
    `SELECT COUNT(*) AS ahead FROM channels
       WHERE status = 'active' AND category = ? AND id != ?
         AND (
           member_count > ?
           OR (member_count = ? AND clicks > ?)
           OR (member_count = ? AND clicks = ? AND id < ?)
         )`
  ).bind(
    channel.category,
    channel.id,
    channel.member_count,
    channel.member_count,
    channel.clicks,
    channel.member_count,
    channel.clicks,
    channel.id
  ).first();
  return (row?.ahead ?? 0) + 1;
}
__name(categoryRank, "categoryRank");
async function memberGrowth(db, channelId) {
  const { results } = await db.prepare(
    `SELECT member_count, captured_at FROM channel_snapshots
       WHERE channel_id = ? ORDER BY captured_at DESC, id DESC LIMIT 2`
  ).bind(channelId).all();
  if (results.length < 2)
    return null;
  const [latest, previous] = results;
  return {
    delta: latest.member_count - previous.member_count,
    fromCount: previous.member_count,
    toCount: latest.member_count,
    since: previous.captured_at,
    until: latest.captured_at
  };
}
__name(memberGrowth, "memberGrowth");
async function listChannelsForRefresh(db, limit) {
  const { results } = await db.prepare(
    `SELECT ${COLS} FROM channels
       WHERE status = 'active' AND username IS NOT NULL AND username != ''
       ORDER BY (member_count > 0), (last_verified_at IS NOT NULL), last_verified_at ASC, updated_at ASC
       LIMIT ?`
  ).bind(limit).all();
  return results;
}
__name(listChannelsForRefresh, "listChannelsForRefresh");
async function recordMemberCount(db, channel, memberCount, nowIso) {
  await db.prepare(
    `UPDATE channels SET member_count = ?, last_verified_at = ?, last_refreshed_at = ?, updated_at = ?
       WHERE id = ?`
  ).bind(memberCount, nowIso, nowIso, nowIso, channel.id).run();
  await db.prepare(`INSERT INTO channel_snapshots (channel_id, slug, member_count, captured_at) VALUES (?, ?, ?, ?)`).bind(channel.id, channel.slug, memberCount, nowIso).run();
}
__name(recordMemberCount, "recordMemberCount");
async function touchRefreshAttempt(db, channelId, nowIso) {
  await db.prepare(`UPDATE channels SET last_verified_at = ?, last_refreshed_at = ? WHERE id = ?`).bind(nowIso, nowIso, channelId).run();
}
__name(touchRefreshAttempt, "touchRefreshAttempt");
var POST_COLS = "p.id, p.channel_id, p.slug, p.tg_msg_id, p.excerpt, p.views, p.published_at";
var NON_ADULT_JOIN = "JOIN channels c ON c.id = p.channel_id AND c.status = 'active' AND c.is_nsfw = 0 AND c.category != 'adult'";
async function upsertPost(db, input) {
  await db.prepare(
    `INSERT INTO channel_posts (channel_id, slug, tg_msg_id, excerpt, views, published_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(channel_id, tg_msg_id) DO UPDATE SET
         slug = excluded.slug,
         excerpt = excluded.excerpt,
         views = MAX(channel_posts.views, excluded.views),
         published_at = excluded.published_at`
  ).bind(input.channel_id, input.slug, input.tg_msg_id, input.excerpt, input.views, input.published_at).run();
}
__name(upsertPost, "upsertPost");
async function prunePosts(db, channelId, keep) {
  await db.prepare(
    `DELETE FROM channel_posts WHERE channel_id = ? AND id NOT IN (
         SELECT id FROM channel_posts WHERE channel_id = ?
         ORDER BY published_at DESC, tg_msg_id DESC LIMIT ?
       )`
  ).bind(channelId, channelId, keep).run();
}
__name(prunePosts, "prunePosts");
async function listPostsForChannel(db, channelId, limit) {
  const { results } = await db.prepare(
    `SELECT ${POST_COLS} FROM channel_posts p ${NON_ADULT_JOIN}
       WHERE p.channel_id = ? ORDER BY p.published_at DESC, p.tg_msg_id DESC LIMIT ?`
  ).bind(channelId, limit).all();
  return results;
}
__name(listPostsForChannel, "listPostsForChannel");
async function listLatestPosts(db, limit) {
  const { results } = await db.prepare(
    `SELECT ${POST_COLS}, c.title AS channel_title, c.username AS channel_username,
              c.lang AS channel_lang, c.country_code AS channel_country_code
       FROM channel_posts p ${NON_ADULT_JOIN}
       ORDER BY p.published_at DESC, p.tg_msg_id DESC LIMIT ?`
  ).bind(limit).all();
  return results;
}
__name(listLatestPosts, "listLatestPosts");
async function listChannelsForPostSync(db, limit) {
  const { results } = await db.prepare(
    `SELECT ${COLS} FROM channels
       WHERE status = 'active' AND is_nsfw = 0 AND category != 'adult'
         AND username IS NOT NULL AND username != ''
       ORDER BY (posts_synced_at IS NOT NULL), posts_synced_at ASC, updated_at ASC
       LIMIT ?`
  ).bind(limit).all();
  return results;
}
__name(listChannelsForPostSync, "listChannelsForPostSync");
async function touchPostsSynced(db, channelId, nowIso) {
  await db.prepare(`UPDATE channels SET posts_synced_at = ? WHERE id = ?`).bind(nowIso, channelId).run();
}
__name(touchPostsSynced, "touchPostsSynced");
async function listByCountry(db, countryCode, limit, offset) {
  const { results } = await db.prepare(
    `SELECT ${COLS} FROM channels
       WHERE status = 'active' AND lower(country_code) = lower(?)
       ORDER BY member_count DESC LIMIT ? OFFSET ?`
  ).bind(countryCode, limit, offset).all();
  return results;
}
__name(listByCountry, "listByCountry");
async function countByCountry(db, countryCode) {
  const row = await db.prepare(
    `SELECT COUNT(*) AS n FROM channels WHERE status = 'active' AND lower(country_code) = lower(?)`
  ).bind(countryCode).first();
  return row?.n ?? 0;
}
__name(countByCountry, "countByCountry");
async function countryCountsUncached(db) {
  const { results } = await db.prepare(
    `SELECT lower(country_code) AS code, COUNT(*) AS n FROM channels
       WHERE status = 'active' AND country_code IS NOT NULL AND country_code != ''
       GROUP BY lower(country_code)`
  ).all();
  return new Map(results.map((r) => [r.code, r.n]));
}
__name(countryCountsUncached, "countryCountsUncached");
async function channelSnapshots(db, channelId, limit = 7) {
  const { results } = await db.prepare(
    `SELECT member_count, captured_at FROM channel_snapshots WHERE channel_id = ? ORDER BY captured_at DESC, id DESC LIMIT ?`
  ).bind(channelId, limit).all();
  return results;
}
__name(channelSnapshots, "channelSnapshots");
async function channelPostStats(db, channelId, sinceIso) {
  const row = await db.prepare(
    `SELECT SUM(CASE WHEN published_at >= ? THEN 1 ELSE 0 END) AS posts_last_7d,
            MAX(published_at) AS last_post_at
     FROM channel_posts WHERE channel_id = ?`
  ).bind(sinceIso, channelId).first();
  return { posts_last_7d: row?.posts_last_7d ?? 0, last_post_at: row?.last_post_at ?? null };
}
__name(channelPostStats, "channelPostStats");
var siteStats = /* @__PURE__ */ __name((db) => cachedAgg(db, "siteStats", () => siteStatsUncached(db)), "siteStats");
var categoryCounts = /* @__PURE__ */ __name((db) => cachedAgg(db, "categoryCounts", () => categoryCountsUncached(db)), "categoryCounts");
var countActive = /* @__PURE__ */ __name((db) => cachedAgg(db, "countActive", () => countActiveUncached(db)), "countActive");
var maxChannelUpdatedAt = /* @__PURE__ */ __name((db) => cachedAgg(db, "maxUpdated", () => maxChannelUpdatedAtUncached(db)), "maxChannelUpdatedAt");
var categoryLastmods = /* @__PURE__ */ __name((db) => cachedAgg(db, "catLastmods", () => categoryLastmodsUncached(db)), "categoryLastmods");
var countryLastmods = /* @__PURE__ */ __name((db) => cachedAgg(db, "countryLastmods", () => countryLastmodsUncached(db)), "countryLastmods");
var tagSitemapStats = /* @__PURE__ */ __name((db) => cachedAgg(db, "tagStats", () => tagSitemapStatsUncached(db)), "tagSitemapStats");
var countryCounts = /* @__PURE__ */ __name((db) => cachedAgg(db, "countryCounts", () => countryCountsUncached(db)), "countryCounts");

// src/posts.ts
var POST_EXCERPT_MAX = 350;
var POST_DISPLAY_MAX = 240;
var POSTS_PER_CHANNEL_KEEP = 15;
var BLOCKED_WORDS = [
  "porn",
  "pornography",
  "pornhub",
  "xvideos",
  "xnxx",
  "redtube",
  "onlyfans",
  "nsfw",
  "xxx",
  "nude",
  "nudes",
  "erotic",
  "hentai",
  "leaks",
  "leaked",
  "sex video",
  "sex videos",
  "adult video",
  "adult videos",
  "hot video",
  "hot videos",
  "18+ video",
  "camgirl",
  "escort service"
];
var BLOCKED_DOMAINS = [
  "onlyfans.com",
  "pornhub.com",
  "xvideos.com",
  "xnxx.com",
  "redtube.com",
  "xhamster.com",
  "youporn.com",
  "fansly.com",
  "manyvids.com",
  // URL shorteners (spam / hidden-destination risk)
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "rb.gy",
  "cutt.ly",
  "shorturl.at",
  "is.gd",
  "ow.ly",
  "buff.ly",
  "rebrand.ly",
  "bl.ink",
  "s.id",
  "v.gd",
  "qr.ae",
  "adf.ly",
  "shorte.st"
];
function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
__name(escapeRegExp, "escapeRegExp");
var BLOCKED_WORD_RE = new RegExp(
  `\\b(${BLOCKED_WORDS.map(escapeRegExp).join("|")})\\b`,
  "i"
);
var BLOCKED_DOMAIN_RE = new RegExp(
  `(?:^|[\\s/(@.])(${BLOCKED_DOMAINS.map(escapeRegExp).join("|")})(?:[\\s/:?#)]|$)`,
  "i"
);
function isPostTextAllowed(text) {
  if (!text.trim())
    return false;
  if (BLOCKED_WORD_RE.test(text))
    return false;
  if (BLOCKED_DOMAIN_RE.test(text))
    return false;
  return true;
}
__name(isPostTextAllowed, "isPostTextAllowed");
function sanitizePostExcerpt(raw2, max = POST_EXCERPT_MAX) {
  const text = raw2.replace(/https?:\/\/\S+/gi, " ").replace(/\bwww\.\S+/gi, " ").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  if (text.length <= max)
    return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}\u2026`;
}
__name(sanitizePostExcerpt, "sanitizePostExcerpt");
function truncateForDisplay(excerpt, max = POST_DISPLAY_MAX) {
  if (excerpt.length <= max)
    return excerpt;
  const cut = excerpt.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}\u2026`;
}
__name(truncateForDisplay, "truncateForDisplay");
var NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "\u2026",
  mdash: "\u2014",
  ndash: "\u2013",
  rsquo: "\u2019",
  lsquo: "\u2018",
  rdquo: "\u201D",
  ldquo: "\u201C"
};
function decodeHtmlEntities(s) {
  return s.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
    const n = parseInt(hex, 16);
    return Number.isFinite(n) && n > 0 && n <= 1114111 ? String.fromCodePoint(n) : " ";
  }).replace(/&#(\d+);/g, (_, dec) => {
    const n = parseInt(dec, 10);
    return Number.isFinite(n) && n > 0 && n <= 1114111 ? String.fromCodePoint(n) : " ";
  }).replace(/&([a-zA-Z]+);/g, (whole, name) => NAMED_ENTITIES[name.toLowerCase()] ?? whole);
}
__name(decodeHtmlEntities, "decodeHtmlEntities");
function parseViews(raw2) {
  const m = raw2.trim().replace(/,/g, "").match(/^([\d.]+)\s*([KMB])?$/i);
  if (!m)
    return 0;
  const base = parseFloat(m[1]);
  if (!Number.isFinite(base))
    return 0;
  const mult = { K: 1e3, M: 1e6, B: 1e9 }[(m[2] ?? "").toUpperCase()] ?? 1;
  return Math.round(base * mult);
}
__name(parseViews, "parseViews");
function parseTmePreview(html, username) {
  const posts = [];
  const blockRe = /data-post="([^"/]+)\/(\d+)"/g;
  const starts = [];
  let m;
  while ((m = blockRe.exec(html)) !== null) {
    starts.push({ index: m.index, user: m[1], msgId: Number(m[2]) });
  }
  const wanted = username.replace(/^@/, "").toLowerCase();
  for (let i = 0; i < starts.length; i++) {
    const start = starts[i];
    if (start.user.toLowerCase() !== wanted)
      continue;
    const segment = html.slice(start.index, starts[i + 1]?.index ?? html.length);
    const textMatch = segment.match(
      /<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>\s*(?:<div class="tgme_widget_message_(?:footer|reply|forwarded)|<div class="tgme_widget_message_info|<\/div>)/
    ) ?? segment.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/);
    if (!textMatch)
      continue;
    const rawText = decodeHtmlEntities(
      textMatch[1].replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ")
    );
    if (!isPostTextAllowed(rawText))
      continue;
    const excerpt = sanitizePostExcerpt(rawText);
    if (!excerpt)
      continue;
    const viewsMatch = segment.match(/<span class="tgme_widget_message_views">([^<]+)<\/span>/);
    const timeMatch = segment.match(/<time[^>]+datetime="([^"]+)"/);
    const published = timeMatch ? new Date(timeMatch[1]) : null;
    posts.push({
      tg_msg_id: start.msgId,
      excerpt,
      views: viewsMatch ? parseViews(viewsMatch[1]) : 0,
      published_at: published && !Number.isNaN(published.getTime()) ? published.toISOString() : (/* @__PURE__ */ new Date(0)).toISOString()
    });
  }
  return posts;
}
__name(parseTmePreview, "parseTmePreview");

// src/seo/googleIndexing.ts
function base64Url(data) {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  let bin = "";
  for (const b of bytes)
    bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(base64Url, "base64Url");
async function getAccessToken(sa, fetchFn) {
  const now = Math.floor(Date.now() / 1e3);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/indexing",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now
    })
  );
  const unsigned = `${header}.${claim}`;
  const pem = sa.private_key.replace(/-----BEGIN PRIVATE KEY-----/, "").replace(/-----END PRIVATE KEY-----/, "").replace(/\s/g, "");
  const keyData = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    "pkcs8",
    keyData.buffer,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const jwt = `${unsigned}.${base64Url(signature)}`;
  const res = await fetchFn("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt
    })
  });
  if (!res.ok)
    return null;
  const json = await res.json();
  return json.access_token ?? null;
}
__name(getAccessToken, "getAccessToken");
async function notifyGoogleIndexing(saJson, urls, fetchFn = fetch) {
  if (!saJson || urls.length === 0)
    return false;
  try {
    const sa = JSON.parse(saJson);
    if (!sa.client_email || !sa.private_key)
      return false;
    const token = await getAccessToken(sa, fetchFn);
    if (!token)
      return false;
    for (const url of urls.slice(0, 10)) {
      await fetchFn("https://indexing.googleapis.com/v3/urlNotifications:publish", {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ url, type: "URL_UPDATED" })
      });
    }
    return true;
  } catch {
    return false;
  }
}
__name(notifyGoogleIndexing, "notifyGoogleIndexing");

// src/telegram.ts
function createTelegramClient(token, fetchFn = fetch) {
  async function call(method, params) {
    const res = await fetchFn(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(params)
    });
    const json = await res.json();
    if (!json.ok || json.result === void 0) {
      throw new Error(`Telegram ${method} failed: ${json.description ?? res.status}`);
    }
    return json.result;
  }
  __name(call, "call");
  return {
    getChat: (chatId) => call("getChat", { chat_id: chatId }),
    getChatMemberCount: (chatId) => call("getChatMemberCount", { chat_id: chatId }),
    getFile: (fileId) => call("getFile", { file_id: fileId }),
    sendMessage: async (chatId, text, replyMarkup) => {
      await call("sendMessage", {
        chat_id: chatId,
        text,
        ...replyMarkup ? { reply_markup: replyMarkup } : {}
      });
    },
    answerCallbackQuery: async (callbackQueryId, text) => {
      await call("answerCallbackQuery", { callback_query_id: callbackQueryId, ...text ? { text } : {} });
    },
    editMessageText: async (chatId, messageId, text) => {
      await call("editMessageText", { chat_id: chatId, message_id: messageId, text });
    }
  };
}
__name(createTelegramClient, "createTelegramClient");
function scrubToken(text, token) {
  return token ? text.split(token).join("[redacted]") : text;
}
__name(scrubToken, "scrubToken");
async function botApiCall(token, method, params, fetchFn) {
  let res;
  try {
    res = await fetchFn(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(params)
    });
  } catch (err) {
    throw new Error(
      scrubToken(`Telegram ${method} request failed: ${err instanceof Error ? err.message : String(err)}`, token)
    );
  }
  const json = await res.json().catch(() => ({}));
  if (!json.ok || json.result === void 0) {
    throw new Error(
      scrubToken(`Telegram ${method} failed: ${json.description ?? `HTTP ${res.status}`}`, token)
    );
  }
  return json.result;
}
__name(botApiCall, "botApiCall");
function sanitizeWebhookInfo(info) {
  let host = null;
  let path = null;
  if (info.url) {
    try {
      const u = new URL(info.url);
      host = u.host;
      path = u.pathname;
    } catch {
      host = null;
      path = null;
    }
  }
  return {
    host,
    path,
    pending_update_count: info.pending_update_count ?? 0,
    last_error: info.last_error_message ?? null,
    last_error_date: info.last_error_date ?? null,
    allowed_updates: info.allowed_updates ?? null
  };
}
__name(sanitizeWebhookInfo, "sanitizeWebhookInfo");
async function getWebhookInfoSanitized(token, fetchFn = fetch) {
  return sanitizeWebhookInfo(await botApiCall(token, "getWebhookInfo", {}, fetchFn));
}
__name(getWebhookInfoSanitized, "getWebhookInfoSanitized");
var WEBHOOK_ALLOWED_UPDATES = [
  "my_chat_member",
  "channel_post",
  "message",
  "callback_query"
];
function parceriaUrl(env) {
  return env.PARCERIA_WEBHOOK_URL || env.PARCERIA_APPS_SCRIPT_URL || void 0;
}
__name(parceriaUrl, "parceriaUrl");
async function ensureWebhook(token, webhookUrl, secretToken, fetchFn = fetch, opts = {}) {
  const current = await getWebhookInfoSanitized(token, fetchFn);
  const want = new URL(webhookUrl);
  const urlOk = current.host === want.host && current.path === want.pathname;
  const updatesOk = current.allowed_updates !== null && WEBHOOK_ALLOWED_UPDATES.every((u) => current.allowed_updates?.includes(u));
  const forced = opts.force === true;
  const hasError = current.last_error !== null && current.last_error !== "";
  if (urlOk && updatesOk && !forced && !hasError) {
    return { changed: false, verified: true, forced: false, reason: "none", after: current };
  }
  const reason = forced ? "force" : hasError && urlOk && updatesOk ? "last_error" : "url_or_updates";
  const { after, verified } = await setupWebhook(token, webhookUrl, secretToken, fetchFn);
  return { changed: true, verified, forced: forced || reason === "last_error", reason, after };
}
__name(ensureWebhook, "ensureWebhook");
var WORKER_PRIVATE_COMMANDS = /* @__PURE__ */ new Set(["/start", "/help", "/add", "/remove", "/stats"]);
function isWorkerHandledUpdate(update, botUsername = "Alisaxsbot") {
  if ((update.callback_query?.data ?? "").startsWith("tgi:"))
    return true;
  const msg = update.message;
  if (!msg || msg.chat.type !== "private")
    return false;
  const text = (msg.text ?? "").trim();
  if (!text.startsWith("/"))
    return false;
  const cmd = text.split(/\s+/)[0].toLowerCase().replace(`@${botUsername.toLowerCase()}`, "");
  return WORKER_PRIVATE_COMMANDS.has(cmd);
}
__name(isWorkerHandledUpdate, "isWorkerHandledUpdate");
async function setupWebhook(token, webhookUrl, secretToken, fetchFn = fetch) {
  const before = await getWebhookInfoSanitized(token, fetchFn);
  await botApiCall(
    token,
    "setWebhook",
    {
      url: webhookUrl,
      secret_token: secretToken,
      allowed_updates: [...WEBHOOK_ALLOWED_UPDATES],
      drop_pending_updates: false
    },
    fetchFn
  );
  const after = await getWebhookInfoSanitized(token, fetchFn);
  let verified = false;
  try {
    const want = new URL(webhookUrl);
    verified = after.host === want.host && after.path === want.pathname;
  } catch {
    verified = false;
  }
  return { before, after, verified };
}
__name(setupWebhook, "setupWebhook");
function siteOrigin(env) {
  const domain = (env.SITE_DOMAIN ?? "localhost").replace(/\/$/, "");
  return domain.startsWith("http") ? domain : `https://${domain}`;
}
__name(siteOrigin, "siteOrigin");
function isIndexableDomain(env) {
  const d = env.SITE_DOMAIN ?? "";
  return d.includes(".") && !d.includes("localhost") && !d.includes("example");
}
__name(isIndexableDomain, "isIndexableDomain");
async function pingIndexers(env, urls, fetchFn) {
  if (!isIndexableDomain(env) || urls.length === 0)
    return;
  const origin = siteOrigin(env);
  const host = origin.replace(/^https?:\/\//, "");
  const jobs = [];
  if (env.INDEXNOW_KEY) {
    jobs.push(
      fetchFn("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          host,
          key: env.INDEXNOW_KEY,
          keyLocation: `${origin}/${env.INDEXNOW_KEY}.txt`,
          urlList: urls
        })
      }).catch(() => void 0)
    );
  }
  jobs.push(
    fetchFn("https://pubsubhubbub.appspot.com/", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        "hub.mode": "publish",
        "hub.url": `${origin}/rss.xml`
      })
    }).catch(() => void 0)
  );
  jobs.push(notifyGoogleIndexing(env.GOOGLE_SA_JSON, urls, fetchFn).catch(() => false));
  await Promise.allSettled(jobs);
}
__name(pingIndexers, "pingIndexers");
async function forwardUpdateToParceria(url, rawBody, fetchFn, botToken) {
  try {
    let body = rawBody;
    if (botToken) {
      try {
        const parsed = JSON.parse(rawBody);
        parsed._tgrank_key = botToken;
        body = JSON.stringify(parsed);
      } catch {
      }
    }
    const res = await fetchFn(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      redirect: "follow"
    });
    if (!res.ok) {
      console.error(`PARCERIA fan-out failed: HTTP ${res.status}`);
    }
  } catch (err) {
    console.error("PARCERIA fan-out error", err);
  }
}
__name(forwardUpdateToParceria, "forwardUpdateToParceria");
function parseTmeMemberCount(html) {
  const m = html.match(/([0-9][0-9\s.,]*[0-9]|[0-9]+(?:\.[0-9]+)?\s*[KMB]?)\s*(?:subscribers|members)/i);
  if (!m)
    return 0;
  const raw2 = m[1].trim().toUpperCase();
  const mult = raw2.endsWith("K") ? 1e3 : raw2.endsWith("M") ? 1e6 : raw2.endsWith("B") ? 1e9 : 1;
  const num = parseFloat(raw2.replace(/[\s,]/g, "").replace(/[KMB]$/, ""));
  return Number.isFinite(num) ? Math.round(num * mult) : 0;
}
__name(parseTmeMemberCount, "parseTmeMemberCount");
async function fetchMemberCount(client, chat, fetchFn) {
  const refs = chat.username ? [`@${chat.username}`, chat.id] : [chat.id];
  for (const ref of refs) {
    try {
      const n = await client.getChatMemberCount(ref);
      if (Number.isFinite(n) && n > 0)
        return Math.floor(n);
    } catch {
    }
  }
  if (chat.username) {
    try {
      const res = await fetchFn(`https://t.me/${encodeURIComponent(chat.username)}`, {
        headers: { "user-agent": "Mozilla/5.0 (compatible; TGRankBot/1.0; +https://tgrank.xyz)" }
      });
      if (res.ok)
        return parseTmeMemberCount(await res.text());
    } catch {
    }
  }
  return 0;
}
__name(fetchMemberCount, "fetchMemberCount");
async function syncChannel(env, client, chatRef, fallbackChat, now, fetchFn, ping = true, addedByTgId) {
  let chat;
  let memberCount = 0;
  try {
    chat = await client.getChat(chatRef);
  } catch {
    if (!fallbackChat)
      throw new Error(`getChat failed for ${chatRef}`);
    chat = fallbackChat;
  }
  if (!chat.username) {
    const existing = await getChannelByChatId(env.DB, chat.id);
    if (existing && existing.status === "active") {
      await setChannelStatus(env.DB, chat.id, "inactive", now.toISOString());
    }
    return null;
  }
  memberCount = await fetchMemberCount(client, chat, fetchFn);
  if (memberCount <= 0) {
    const existing = await getChannelByChatId(env.DB, chat.id);
    memberCount = existing?.member_count ?? 0;
  }
  const title = chat.title ?? chat.username ?? "Telegram Channel";
  const description = chat.description ?? "";
  const prior = await getChannelByChatId(env.DB, chat.id);
  const picked = prior && prior.added_by_tg_id !== null ? prior : null;
  const category = picked ? picked.category : categorize(title, chat.username ?? null, description);
  const tags = picked ? JSON.parse(picked.tags) : extractKeywords(title, chat.username ?? null, description, category);
  const row = await upsertChannel(
    env.DB,
    {
      chat_id: chat.id,
      username: chat.username ?? null,
      slug: channelSlug(chat.username, chat.id),
      title,
      description,
      invite_link: chat.invite_link ?? null,
      member_count: memberCount,
      photo_file_id: chat.photo?.big_file_id ?? chat.photo?.small_file_id ?? null,
      category,
      tags,
      status: "active",
      added_by_tg_id: addedByTgId ?? null
    },
    now.toISOString()
  );
  if (ping) {
    const origin = siteOrigin(env);
    await pingIndexers(env, [`${origin}/channel/${row.slug}`, `${origin}/category/${row.category}`, `${origin}/sitemap-main.xml`, `${origin}/html-sitemap`, `${origin}/new`, `${origin}/rss.xml`], fetchFn);
  }
  return row;
}
__name(syncChannel, "syncChannel");
var REFRESH_THROTTLE_MS = 6 * 60 * 60 * 1e3;
function adminIds(env) {
  return new Set(
    (env.ADMIN_TELEGRAM_IDS ?? "").split(",").map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n !== 0)
  );
}
__name(adminIds, "adminIds");
async function storeChannelPost(env, channel, post, now) {
  if (channel.is_nsfw === 1 || channel.category === "adult")
    return false;
  const raw2 = post.text ?? post.caption ?? "";
  if (!isPostTextAllowed(raw2))
    return false;
  const excerpt = sanitizePostExcerpt(raw2);
  if (!excerpt)
    return false;
  const published = post.date && Number.isFinite(post.date) ? new Date(post.date * 1e3) : now;
  await upsertPost(env.DB, {
    channel_id: channel.id,
    slug: channel.slug,
    tg_msg_id: post.message_id,
    excerpt,
    views: 0,
    // Bot API does not expose channel post views
    published_at: published.toISOString()
  });
  await prunePosts(env.DB, channel.id, POSTS_PER_CHANNEL_KEEP);
  return true;
}
__name(storeChannelPost, "storeChannelPost");
var PICKER_CATEGORY_SLUGS = [
  "crypto-trading",
  "tech-ai",
  "news-updates",
  "videos-media",
  "entertainment",
  "gaming",
  "deals-offers",
  "education",
  "lifestyle",
  "community",
  "adult"
  // separate bottom row
];
function categoryPickerKeyboard(channel) {
  const buttons = PICKER_CATEGORY_SLUGS.map((slug) => {
    const def = CATEGORIES.find((c) => c.slug === slug) ?? categoryBySlug(slug);
    return { text: def.name, callback_data: `tgi:cat:${channel.chat_id}:${slug}` };
  });
  const rows = [];
  const main = buttons.slice(0, -1);
  for (let i = 0; i < main.length; i += 2)
    rows.push(main.slice(i, i + 2));
  rows.push([buttons[buttons.length - 1]]);
  return { inline_keyboard: rows };
}
__name(categoryPickerKeyboard, "categoryPickerKeyboard");
async function sendCategoryPicker(env, client, channel, adderId) {
  const text = `Channel added to ${env.SITE_NAME ?? "TGRank"}: ${channel.title}${channel.username ? ` (@${channel.username})` : ""}.
Choose its category:`;
  const keyboard = categoryPickerKeyboard(channel);
  const ownerId = [...adminIds(env)][0];
  const targets = [adderId, ownerId].filter(
    (id, i, arr) => id !== void 0 && arr.indexOf(id) === i
  );
  for (const target of targets) {
    try {
      await client.sendMessage(target, text, keyboard);
      return;
    } catch {
    }
  }
}
__name(sendCategoryPicker, "sendCategoryPicker");
async function handleUpdate(env, client, update, now, fetchFn) {
  const botUsername = (env.BOT_USERNAME ?? "Alisaxsbot").toLowerCase();
  if (update.my_chat_member) {
    const { chat, new_chat_member, from } = update.my_chat_member;
    if (chat.type !== "channel" && chat.type !== "supergroup")
      return { action: "ignored-non-channel" };
    if (new_chat_member.status === "administrator" || new_chat_member.status === "member") {
      const row = await syncChannel(env, client, chat.id, chat, now, fetchFn, true, from?.id);
      if (!row)
        return { action: "ignored-private" };
      await sendCategoryPicker(env, client, row, from?.id);
      return { action: `indexed:${row.slug}` };
    }
    if (new_chat_member.status === "left" || new_chat_member.status === "kicked") {
      await setChannelStatus(env.DB, chat.id, "inactive", now.toISOString());
      return { action: "deactivated" };
    }
    return { action: "ignored-status" };
  }
  if (update.channel_post) {
    const chat = update.channel_post.chat;
    const existing = await getChannelByChatId(env.DB, chat.id);
    if (!existing) {
      const row = await syncChannel(env, client, chat.id, chat, now, fetchFn);
      if (!row)
        return { action: "ignored-private" };
      await storeChannelPost(env, row, update.channel_post, now);
      return { action: `auto-registered:${row.slug}` };
    }
    await touchChannelActivity(env.DB, chat.id, now.toISOString());
    const lastRefresh = existing.last_refreshed_at ? Date.parse(existing.last_refreshed_at) : 0;
    if (now.getTime() - lastRefresh >= REFRESH_THROTTLE_MS) {
      const row = await syncChannel(env, client, chat.id, chat, now, fetchFn);
      if (!row)
        return { action: "ignored-private" };
      await storeChannelPost(env, row, update.channel_post, now);
      return { action: `refreshed:${row.slug}` };
    }
    await storeChannelPost(env, existing, update.channel_post, now);
    return { action: "activity-touched" };
  }
  if (update.callback_query) {
    const cb = update.callback_query;
    const data = cb.data ?? "";
    if (!data.startsWith("tgi:cat:"))
      return { action: "ignored-callback" };
    const [, , target, categorySlug] = data.split(":");
    const def = CATEGORIES.find((c) => c.slug === categorySlug);
    if (!def || !target) {
      await client.answerCallbackQuery?.(cb.id, "Unknown category.").catch(() => void 0);
      return { action: "category-unknown" };
    }
    const channel = await getChannelBySlug(env.DB, target) ?? (/^-?[0-9]+$/.test(target) ? await getChannelByChatId(env.DB, Number(target)) : null);
    if (!channel) {
      await client.answerCallbackQuery?.(cb.id, "Channel not found.").catch(() => void 0);
      return { action: "category-channel-not-found" };
    }
    const clickerId = cb.from?.id;
    const authorized = clickerId !== void 0 && (clickerId === channel.added_by_tg_id || adminIds(env).has(clickerId));
    if (!authorized) {
      await client.answerCallbackQuery?.(cb.id, "Only the user who added this channel can set its category.").catch(() => void 0);
      return { action: "category-unauthorized" };
    }
    const tags = extractKeywords(channel.title, channel.username, channel.description, def.slug);
    await setChannelCategory(env.DB, channel.id, def.slug, tags, now.toISOString());
    await client.answerCallbackQuery?.(cb.id, `Category set: ${def.name}`).catch(() => void 0);
    if (cb.message) {
      const link = `${siteOrigin(env)}/channel/${channel.slug}`;
      await client.editMessageText?.(
        cb.message.chat.id,
        cb.message.message_id,
        `\u2705 ${channel.title}${channel.username ? ` (@${channel.username})` : ""} is now in ${def.name}.
${link}`
      ).catch(() => void 0);
    }
    const origin = siteOrigin(env);
    await pingIndexers(env, [`${origin}/channel/${channel.slug}`, `${origin}/category/${def.slug}`, `${origin}/sitemap-main.xml`, `${origin}/html-sitemap`], fetchFn);
    return { action: `category-set:${channel.slug}:${def.slug}` };
  }
  if (update.message) {
    const msg = update.message;
    const fromId = msg.from?.id;
    const isAdmin = fromId !== void 0 && adminIds(env).has(fromId);
    const forwardedChat = msg.forward_origin?.type === "channel" ? msg.forward_origin.chat : msg.forward_from_chat;
    if (forwardedChat && (forwardedChat.type === "channel" || forwardedChat.type === "supergroup")) {
      const row = await syncChannel(env, client, forwardedChat.id, forwardedChat, now, fetchFn);
      if (!row) {
        if (isAdmin)
          await client.sendMessage(msg.chat.id, "\u23ED Skipped: private channel (no public username).").catch(() => void 0);
        return { action: "ignored-private" };
      }
      if (isAdmin)
        await client.sendMessage(msg.chat.id, `\u2705 Indexed: ${row.title} \u2192 ${siteOrigin(env)}/channel/${row.slug}`).catch(() => void 0);
      return { action: `forward-indexed:${row.slug}` };
    }
    const text = (msg.text ?? "").trim();
    if (!text.startsWith("/"))
      return { action: "ignored-message" };
    const [rawCmd, ...args] = text.split(/\s+/);
    const cmd = rawCmd.toLowerCase().replace(`@${botUsername}`, "");
    if (cmd === "/start" || cmd === "/help") {
      const origin = siteOrigin(env);
      await client.sendMessage(
        msg.chat.id,
        `\u{1F44B} Welcome to ${env.SITE_NAME ?? "TGRank"} \u2014 Telegram Channels Directory.

\u2022 Add @${env.BOT_USERNAME ?? "Alisaxsbot"} as an admin to your channel \u2014 it gets listed automatically in seconds, then pick its category here.
\u2022 Or send /add @channel to list a public channel now.
\u2022 Browse trending channels: ${origin}/trending`,
        {
          inline_keyboard: [
            [{ text: "\u{1F310} Browse TGRank", url: origin }],
            [{ text: "\u2795 How to add your channel", url: `${origin}/submit` }]
          ]
        }
      ).catch(() => void 0);
      return { action: "help" };
    }
    if (cmd === "/add") {
      const usernames = args.map((a) => a.replace(/^https?:\/\/(?:t\.me|telegram\.me)\//i, "").replace(/^@/, "").replace(/\/.*$/, "")).filter((u) => /^[A-Za-z0-9_]{3,32}$/.test(u)).slice(0, 5);
      if (usernames.length === 0) {
        await client.sendMessage(msg.chat.id, "Usage: /add @channel\nExample: /add @WatcherGuru").catch(() => void 0);
        return { action: "bulk-add:0" };
      }
      const done = [];
      const added = [];
      for (const u of usernames) {
        try {
          const row = await syncChannel(env, client, `@${u}`, void 0, now, fetchFn, true, fromId);
          if (row)
            added.push(row);
          done.push(
            row ? `\u2705 @${u} listed (${row.member_count.toLocaleString("en-US")} members) \u2192 ${siteOrigin(env)}/channel/${row.slug}` : `\u23ED @${u} (private, no public username)`
          );
        } catch {
          done.push(`\u274C @${u} (not found or bot has no access)`);
        }
      }
      await client.sendMessage(msg.chat.id, done.join("\n")).catch(() => void 0);
      if (isAdmin) {
        for (const row of added)
          await sendCategoryPicker(env, client, row, fromId);
      }
      return { action: `bulk-add:${usernames.length}` };
    }
    if (!isAdmin) {
      if (cmd === "/remove" || cmd === "/stats") {
        await client.sendMessage(msg.chat.id, "\u{1F512} This command is for the bot owner only.").catch(() => void 0);
      }
      return { action: "ignored-non-admin" };
    }
    if (cmd === "/remove") {
      const target = (args[0] ?? "").replace(/^@/, "");
      const row = target ? await getChannelByUsername(env.DB, target) : null;
      if (row) {
        await setChannelStatus(env.DB, row.chat_id, "inactive", now.toISOString());
        await client.sendMessage(msg.chat.id, `\u{1F5D1} Removed @${target} from the directory.`).catch(() => void 0);
        return { action: `removed:${row.slug}` };
      }
      await client.sendMessage(msg.chat.id, `Not found: @${target}`).catch(() => void 0);
      return { action: "remove-not-found" };
    }
    if (cmd === "/stats") {
      const stats = await siteStats(env.DB);
      await client.sendMessage(
        msg.chat.id,
        `\u{1F4CA} ${env.SITE_NAME ?? "TGRank"} stats
Channels indexed: ${stats.channels}
Total subscribers: ${stats.subscribers.toLocaleString("en-US")}
Join clicks: ${stats.clicks}`
      ).catch(() => void 0);
      return { action: "stats" };
    }
    return { action: "ignored-command" };
  }
  return { action: "ignored" };
}
__name(handleUpdate, "handleUpdate");

// src/render.ts
function formatDateEn(iso) {
  if (!iso)
    return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime()))
    return iso.slice(0, 10);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
__name(formatDateEn, "formatDateEn");
function esc(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
__name(esc, "esc");
var CSS = `
:root{
--page:#0B0E11;--surface:#12161C;--hover:#181E27;--border:rgba(255,255,255,.08);
--text:#E6EDF3;--muted:#8B949E;--accent:#229ED9;--accent-hover:#1b87bd;
--up:#16A34A;--down:#DC2626;--adult-bg:rgba(217,119,6,.12);--adult:#D97706;
--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;
color-scheme:dark}
html[data-theme="light"]{
--page:#F7F8FA;--surface:#FFFFFF;--hover:#F1F5F9;--border:rgba(15,23,42,.08);
--text:#0F172A;--muted:#64748B;color-scheme:light}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
font-size:14px;line-height:1.5;background:var(--page);color:var(--text);
-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent}
::selection{background:var(--accent);color:#fff}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline;text-underline-offset:3px}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:2px}
h1{font-size:22px;font-weight:600;line-height:1.3;margin:0}
h2{font-size:15px;font-weight:600;line-height:1.4}
h3{font-size:14px;font-weight:600;line-height:1.4}
.mono{font-family:var(--mono);font-variant-numeric:tabular-nums}
.wrap{max-width:1200px;margin:0 auto;padding:0 16px}
.wrap.narrow{max-width:960px}
.skip{position:absolute;left:-999px;top:0;background:var(--accent);color:#fff;padding:8px 14px;z-index:50}
.skip:focus{left:0}
/* Header \u2014 52px sticky bar */
header.site{position:sticky;top:0;z-index:20;background:var(--page);border-bottom:1px solid var(--border)}
.nav{height:52px;display:flex;align-items:center;gap:16px}
.logo{display:inline-flex;align-items:center;gap:7px;font-size:15px;font-weight:600;color:var(--text);white-space:nowrap}
.logo:hover{text-decoration:none}
.logo img{width:24px;height:24px;flex:0 0 24px;border-radius:6px}
.logo span{color:var(--accent)}
.hsearch{flex:1 1 auto;min-width:0;max-width:420px;display:flex}
.hsearch input{flex:1;min-width:0;height:34px;padding:0 10px;border:1px solid var(--border);border-radius:6px;
background:var(--surface);color:var(--text);font-size:16px;font-family:inherit}
.hsearch input::placeholder{color:var(--muted);font-size:14px}
.hsearch input:focus{outline:none;border-color:var(--accent)}
.nav nav{flex:0 0 auto;margin-left:auto;display:flex;align-items:center;gap:4px}
.nav nav a{color:var(--muted);font-size:14px;padding:6px 9px;border-radius:6px;white-space:nowrap;
transition:color 150ms ease-out,background 150ms ease-out}
.nav nav a:hover{color:var(--text);background:var(--hover);text-decoration:none}
.theme-btn{background:transparent;color:var(--muted);border:1px solid var(--border);border-radius:6px;
height:34px;padding:0 10px;cursor:pointer;font-size:13px;font-family:inherit;display:inline-flex;align-items:center;gap:6px;
transition:color 150ms ease-out,background 150ms ease-out}
.theme-btn svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.theme-btn:hover{color:var(--text);background:var(--hover)}
main{padding:20px 0 8px}
main.wrap{padding-left:16px;padding-right:16px}
/* Page head / sort tabs */
.page-sub{color:var(--muted);margin:4px 0 0}
.tabs{display:flex;gap:2px;border-bottom:1px solid var(--border);margin:16px 0 0}
.tabs a{color:var(--muted);font-size:14px;padding:7px 12px;border-bottom:2px solid transparent;margin-bottom:-1px}
.tabs a:hover{color:var(--text);text-decoration:none}
.tabs a[aria-current="page"]{color:var(--text);border-bottom-color:var(--accent);font-weight:600}
/* Layout: sidebar + main */
.layout{display:grid;grid-template-columns:232px minmax(0,1fr);gap:24px;align-items:start;margin-top:16px}
.side{position:sticky;top:68px}
.side h2{font-size:12px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin:0 0 8px}
.side nav{display:flex;flex-direction:column}
.side a{display:flex;justify-content:space-between;align-items:baseline;gap:8px;color:var(--text);
padding:6px 8px;border-radius:6px;font-size:14px;transition:background 150ms ease-out}
.side a:hover{background:var(--hover);text-decoration:none}
.side a small{font-family:var(--mono);font-variant-numeric:tabular-nums;color:var(--muted);font-size:12px}
.side .side-submit{margin-top:14px;color:var(--accent);font-size:13px;padding:6px 8px;display:inline-block}
/* Ranking table */
.rank-head,.rank-row{display:grid;grid-template-columns:44px minmax(0,1fr) 128px 104px 52px;gap:12px;align-items:center}
.rank-head{padding:8px 12px;color:var(--muted);font-size:12px;border-bottom:1px solid var(--border)}
.rank-head .r{text-align:right}
.rank-list{background:var(--surface);border:1px solid var(--border);border-radius:8px;overflow:hidden}
.rank-head + .rank-list{border-top:0;border-radius:0 0 8px 8px}
.rank-row{padding:9px 12px;color:var(--text);border-top:1px solid var(--border);
box-shadow:inset 2px 0 0 transparent;transition:background 150ms ease-out}
.rank-row:first-child{border-top:0}
.rank-row:hover{background:var(--hover);text-decoration:none}
.rank-row.top{box-shadow:inset 2px 0 0 var(--accent)}
.rank-num{font-family:var(--mono);font-variant-numeric:tabular-nums;color:var(--muted);font-size:13px;text-align:right;padding-right:4px}
.rank-main{display:flex;gap:10px;align-items:center;min-width:0}
.avatar{border-radius:50%;object-fit:cover;background:var(--hover);flex:0 0 auto}
.rank-main .avatar{width:40px;height:40px}
.rank-text{min-width:0}
.rank-text h3{margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rank-text .handle{font-family:var(--mono);font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.rank-text .desc{color:var(--muted);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.catchip{display:inline-block;border:1px solid var(--border);color:var(--muted);border-radius:999px;
padding:2px 9px;font-size:12px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.catchip.adult{background:var(--adult-bg);color:var(--adult);border-color:transparent;font-weight:600}
.members{font-family:var(--mono);font-variant-numeric:tabular-nums;text-align:right;font-size:13.5px}
.members span{display:block;font-family:inherit;color:var(--muted);font-size:11px}
.open-link{color:var(--accent);font-size:13px;text-align:right;white-space:nowrap}
.empty{color:var(--muted);padding:16px 12px}
/* Pills / tags / pager */
.pills,.tags{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0}
.pill{display:inline-flex;align-items:center;gap:6px;background:var(--surface);border:1px solid var(--border);
color:var(--text);border-radius:999px;padding:5px 12px;font-size:13px;transition:background 150ms ease-out}
.pill:hover{background:var(--hover);text-decoration:none}
.pill small{font-family:var(--mono);color:var(--muted);font-size:12px}
.pager{display:flex;gap:8px;justify-content:center;align-items:center;margin:20px 0;flex-wrap:wrap;color:var(--muted)}
/* Buttons \u2014 single filled accent CTA type */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;background:var(--accent);color:#fff;
border:0;border-radius:6px;padding:10px 20px;font-weight:600;font-size:14px;cursor:pointer;font-family:inherit;
min-height:40px;transition:background 150ms ease-out}
.btn:hover{background:var(--accent-hover);text-decoration:none}
.btn svg{width:15px;height:15px;fill:#fff}
/* Search page form */
.search{display:flex;gap:8px;max-width:520px;margin:16px 0}
.search input{flex:1;min-width:0;height:40px;padding:0 12px;border:1px solid var(--border);border-radius:6px;
background:var(--surface);color:var(--text);font-size:16px;font-family:inherit}
.search input:focus{outline:none;border-color:var(--accent)}
/* Breadcrumb */
.crumbs{color:var(--muted);font-size:13px;margin:0 0 16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.crumbs a{color:var(--muted)}
/* Channel page */
.profile-head{display:flex;gap:16px;align-items:flex-start}
.profile-head .avatar{width:64px;height:64px}
.profile-head .handle{font-family:var(--mono);font-size:13px;color:var(--muted)}
.profile-pills{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center}
.badge{display:inline-block;border:1px solid var(--border);color:var(--muted);border-radius:999px;padding:2px 9px;font-size:12px}
.badge.live{color:var(--up);border-color:transparent;background:rgba(22,163,74,.12);font-weight:600}
.badge.adult{background:var(--adult-bg);color:var(--adult);border-color:transparent;font-weight:600}
.cta-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:18px 0}
.cta-note{color:var(--muted);font-size:13px}
.statbar{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));background:var(--surface);
border:1px solid var(--border);border-radius:8px;overflow:hidden;margin:0 0 8px}
.stat{padding:12px 14px;border-left:1px solid var(--border)}
.stat:first-child{border-left:0}
.stat b{display:block;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.stat span{color:var(--muted);font-size:12px}
section.block{margin-top:28px}
section.block>h2{margin:0 0 10px}
.prose{max-width:760px}
.prose blockquote{margin:0;padding:12px 16px;border-left:3px solid var(--accent);background:var(--surface);border-radius:0 8px 8px 0}
.prose blockquote p{margin:0}
.snap-table{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--border);border-radius:8px;overflow:hidden}
.snap-table th,.snap-table td{text-align:left;padding:8px 12px;border-bottom:1px solid var(--border)}
.snap-table th{color:var(--muted);font-weight:600}
.snap-table tr:last-child td{border-bottom:0}
.prose p{margin:0 0 12px}
.prose .muted,.muted{color:var(--muted)}
ol.steps{margin:0;padding-left:20px}
ol.steps li{margin-bottom:8px}
ol.steps li::marker{font-family:var(--mono);color:var(--muted)}
.badge-preview{display:inline-flex;align-items:center;gap:7px;background:var(--surface);border:1px solid var(--border);
border-radius:999px;padding:6px 12px 6px 7px;color:var(--text);font-size:13px;font-weight:600}
.badge-preview:hover{background:var(--hover);text-decoration:none}
.badge-preview img{width:18px;height:18px;border-radius:50%;object-fit:cover}
pre.snippet{background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:12px 14px;
overflow-x:auto;font-family:var(--mono);font-size:12.5px;line-height:1.55;margin:12px 0 0}
pre.snippet code{white-space:pre}
.faq details{background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:0 14px;margin:0 0 8px}
.faq summary{font-weight:600;cursor:pointer;padding:12px 0;list-style:none;display:flex;justify-content:space-between;gap:14px;align-items:center}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"+";color:var(--muted);font-size:16px;line-height:1;flex:0 0 auto}
.faq details[open ] summary::after{content:"\u2013"}
.faq details p{margin:0 0 14px;color:var(--muted)}
/* Footer \u2014 single hairline bar */
footer.site{border-top:1px solid var(--border);margin-top:40px;padding:16px 0 calc(20px + env(safe-area-inset-bottom));
color:var(--muted);font-size:13px}
.foot-bar{display:flex;gap:8px 18px;flex-wrap:wrap;align-items:center}
.foot-bar nav{display:flex;gap:8px 16px;flex-wrap:wrap}
.foot-bar a{color:var(--muted)}
.foot-bar a:hover{color:var(--text)}
.foot-note{margin:10px 0 0;color:var(--muted);max-width:760px}
/* Recent posts feed (non-adult channels only) */
.post-list{background:var(--surface);border:1px solid var(--border);border-radius:8px;overflow:hidden}
.post{padding:12px 14px;border-top:1px solid var(--border)}
.post:first-child{border-top:0}
.post-meta{display:flex;gap:10px;flex-wrap:wrap;align-items:baseline;color:var(--muted);font-size:12px;margin-bottom:4px}
.post-meta .mono{font-variant-numeric:tabular-nums}
.post-chan{font-weight:600;font-size:13px}
.post p{margin:0;color:var(--text);overflow-wrap:anywhere}
.post-open{font-size:13px;white-space:nowrap}
/* HTML sitemap */
.sitemap-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px;margin-top:16px}
.sitemap-grid h2{margin:0 0 8px}
.sitemap-grid ul{list-style:none;margin:0;padding:0}
.sitemap-grid li{margin:0 0 6px}
.sitemap-grid small{color:var(--muted);font-family:var(--mono)}
/* Responsive */
@media (max-width:900px){
.rank-head,.rank-row{grid-template-columns:36px minmax(0,1fr) 96px 44px}
.rank-cat{display:none}
}
@media (max-width:767px){
.layout{grid-template-columns:minmax(0,1fr);gap:16px}
.side{position:static}
.side nav{flex-direction:row;flex-wrap:wrap;gap:2px}
.side a{flex:1 1 44%}
}
@media (max-width:640px){
.nav{gap:8px}
.logo{font-size:14px;gap:5px}
.theme-btn{padding:0 7px}
.theme-btn span{display:none}
.nav nav a{padding:6px 5px}
.nav nav a.nav-trending{display:none}
.hsearch{max-width:none}
.rank-head{display:none}
.rank-list{border-radius:8px}
.rank-row{grid-template-columns:30px minmax(0,1fr) 82px;padding:9px 10px;gap:9px}
.open-link{display:none}
.rank-text .desc{display:none}
.members{font-size:12.5px}
.statbar{grid-template-columns:1fr 1fr}
.stat{border-left:0;border-top:1px solid var(--border)}
.stat:nth-child(-n+2){border-top:0}
.profile-head{gap:12px}
.cta-row .btn{width:100%}
}
@media (prefers-reduced-motion:reduce){
*,*::before,*::after{transition:none!important;animation:none!important}
}
`;
var LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="TGRank logo"><rect width="512" height="512" rx="112" fill="#229ED9"/><path fill="#ffffff" d="M430 92 356 402c-5 24-20 30-40 19l-108-80-52 50c-6 6-11 11-22 11l8-113 205-185c9-8 2-12-13-4L83 258 8 234c-29-9-30-29 6-43L411 41c25-9 46 6 19 51Z" transform="translate(28 18) scale(0.88)"/><rect x="118" y="428" width="276" height="26" rx="13" fill="#ffffff" opacity="0.92"/><rect x="158" y="466" width="196" height="18" rx="9" fill="#ffffff" opacity="0.55"/></svg>`;
var FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#229ED9"/><path fill="#ffffff" d="M430 92 356 402c-5 24-20 30-40 19l-108-80-52 50c-6 6-11 11-22 11l8-113 205-185c9-8 2-12-13-4L83 258 8 234c-29-9-30-29 6-43L411 41c25-9 46 6 19 51Z" transform="translate(28 42) scale(0.88)"/></svg>`;
function ogSvg(siteName) {
  const name = esc(siteName);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#0B0E11"/><rect x="90" y="150" width="330" height="330" rx="72" fill="#229ED9"/><path fill="#ffffff" d="M430 92 356 402c-5 24-20 30-40 19l-108-80-52 50c-6 6-11 11-22 11l8-113 205-185c9-8 2-12-13-4L83 258 8 234c-29-9-30-29 6-43L411 41c25-9 46 6 19 51Z" transform="translate(118 178) scale(0.58)"/><text x="490" y="300" font-family="system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif" font-size="92" font-weight="700" fill="#E6EDF3">${name}</text><text x="494" y="372" font-family="system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif" font-size="40" fill="#8B949E">Telegram Channels Directory</text><text x="494" y="432" font-family="system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif" font-size="32" fill="#229ED9">Find &amp; join channels by category</text></svg>`;
}
__name(ogSvg, "ogSvg");
function manifestJson(env) {
  const siteName = env.SITE_NAME ?? "TGRank";
  return JSON.stringify({
    name: `${siteName} \u2014 Telegram Channels Directory`,
    short_name: siteName,
    description: "Discover and join Telegram channels by category and country, ranked by member count.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0B0E11",
    theme_color: "#0B0E11",
    icons: [
      { src: "/logo.svg", sizes: "any", type: "image/png", purpose: "any" },
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" }
    ]
  });
}
__name(manifestJson, "manifestJson");
function layout(env, meta, body) {
  const origin = siteOrigin(env);
  const siteName = env.SITE_NAME ?? "TGRank";
  const canonical = `${origin}${meta.path}`;
  const image = meta.image ?? `${origin}/og.png?v=2`;
  const jsonLd = (meta.jsonLd ?? []).map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}<\/script>`).join("\n");
  const gsc = `<meta name="yandex-verification" content="60f231ca387a5b53"><meta name="p:domain_verify" content="635fea319921e2dc88076be5c68827ca"/>` + (env.GOOGLE_SITE_VERIFICATION ? `<meta name="google-site-verification" content="${esc(env.GOOGLE_SITE_VERIFICATION)}">` : "");
  const wordmark = `<span class="wm">TG<span>Rank</span></span>`;
  const lang = meta.lang ?? "en";
  const alternates = meta.alternates?.length ? meta.alternates : [
    { hreflang: "en", path: meta.path },
    { hreflang: "x-default", path: meta.path }
  ];
  return `<!doctype html>
<html lang="${esc(lang)}"${meta.dir ? ` dir="${meta.dir}"` : ""} data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark light">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0B0E11">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#F7F8FA">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
${meta.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow">'}
<link rel="canonical" href="${esc(canonical)}">
${alternates.map((a) => `<link rel="alternate" hreflang="${esc(a.hreflang)}" href="${esc(origin + a.path)}">`).join("\n")}
${meta.prevPath ? `<link rel="prev" href="${esc(origin + meta.prevPath)}">` : ""}
${meta.nextPath ? `<link rel="next" href="${esc(origin + meta.nextPath)}">` : ""}
${gsc}
<meta property="og:type" content="${esc(meta.ogType ?? "website")}">
<meta property="og:locale" content="${esc(meta.ogLocale ?? "en_US")}">
${alternates.filter((a) => a.hreflang !== "x-default" && a.hreflang !== lang).map((a) => `<meta property="og:locale:alternate" content="${esc(a.hreflang)}">`).join("\n")}
<meta property="og:site_name" content="${esc(siteName)}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:alt" content="${esc(siteName)} \u2014 Telegram Channels Directory">
${meta.image ? "" : `<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:type" content="image/png">`}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(meta.title)}">
<meta name="twitter:description" content="${esc(meta.description)}">
<meta name="twitter:image" content="${esc(image)}">
<link rel="alternate" type="application/rss+xml" title="${esc(siteName)} \u2014 New Telegram Channels" href="${origin}/rss.xml">
<style>${CSS}</style>
${jsonLd}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site"><div class="wrap nav">
<a class="logo" href="/"><img src="/logo.svg" alt="${esc(siteName)} logo" width="24" height="24">${wordmark}</a>
<form class="hsearch" action="/search" method="get" role="search">
<input type="search" name="q" placeholder="Search channels" aria-label="Search Telegram channels">
</form>
<nav>
<a class="nav-trending" href="/trending">Trending</a>
<a href="/submit">Submit</a>
<a href="/login">Log in</a>
<button class="theme-btn" type="button" onclick="var h=document.documentElement;h.dataset.theme=h.dataset.theme==='light'?'dark':'light';try{localStorage.setItem('tg-theme',h.dataset.theme)}catch(e){}" aria-label="Toggle dark or light theme"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><span>Theme</span></button>
</nav>
</div></header>
<main class="wrap${meta.narrow ? " narrow" : ""}" id="main">
${body}
</main>
<footer class="site"><div class="wrap">
<div class="foot-bar"><span>\xA9 ${Math.max(2027, (/* @__PURE__ */ new Date()).getUTCFullYear())} ${esc(siteName)} \u2014 Telegram channels directory</span>
<nav><a href="/about">About</a><a href="/reports/trending">Trending Report</a><a href="/privacy-policy">Privacy</a><a href="/terms">Terms</a><a href="/dmca">DMCA</a><a href="/contact">Contact</a><a href="/html-sitemap">HTML Sitemap</a><a href="/sitemap-main.xml">Sitemap</a><a href="/rss.xml">RSS</a></nav></div>
<p class="foot-note">Channels are listed automatically when @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} is added as an administrator. Not affiliated with Telegram Messenger LLP.</p>
</div></footer>
<script>try{var t=localStorage.getItem('tg-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}<\/script>
</body>
</html>`;
}
__name(layout, "layout");
function channelInitial(channel) {
  for (const source of [channel?.title, channel?.username]) {
    if (typeof source !== "string")
      continue;
    for (const ch of source) {
      if (/[\p{L}\p{N}]/u.test(ch))
        return ch.toUpperCase();
    }
  }
  return "T";
}
__name(channelInitial, "channelInitial");
function avatarUrl(channel) {
  if (channel.photo_file_id)
    return `/media/avatar/${encodeURIComponent(channel.photo_file_id)}?v=3`;
  if (channel.username)
    return `/media/avatar-user/${encodeURIComponent(channel.username)}.jpg?v=3`;
  return avatarFallback(channel);
}
__name(avatarUrl, "avatarUrl");
function avatarFallback(channel) {
  return `/media/avatar/fallback-${encodeURIComponent(channelInitial(channel))}.svg`;
}
__name(avatarFallback, "avatarFallback");
function channelCard(channel, rank, labels) {
  const cat = categoryBySlug(channel.category);
  const rankLabel = rank ? String(rank).padStart(2, "0") : "\xB7\xB7";
  return `<a class="rank-row${rank && rank <= 3 ? " top" : ""}" href="/channel/${esc(channel.slug)}">
<span class="rank-num">${rankLabel}</span>
<span class="rank-main"><img class="avatar" src="${esc(avatarUrl(channel))}" onerror="this.onerror=null;this.src='${esc(avatarFallback(channel))}'" alt="" width="40" height="40" loading="lazy">
<span class="rank-text"><h3>${esc(channel.title)}</h3>
<span class="handle">${channel.username ? `@${esc(channel.username)}` : esc(labels?.privateChannel ?? "Private channel")}</span>
${channel.description ? `<span class="desc">${esc(channel.description)}</span>` : ""}</span></span>
<span class="rank-cat"><span class="catchip${channel.category === "adult" ? " adult" : ""}">${esc(cat.name)}</span></span>
<span class="members">${channel.member_count > 0 ? channel.member_count.toLocaleString("en-US") : "\u2014"}<span>${esc(labels?.members ?? "members")}</span></span>
<span class="open-link">${esc(labels?.open ?? "Open")}</span></a>`;
}
__name(channelCard, "channelCard");
function channelGrid(channels, opts = {}) {
  if (channels.length === 0)
    return `<div class="rank-list"><p class="empty">No channels listed yet. <a href="/submit">Add the first one</a>.</p></div>`;
  const showRank = opts.showRank ?? true;
  const head = showRank ? `<div class="rank-head"><span class="r">#</span><span>${esc(opts.labels?.channel ?? "Channel")}</span><span class="rank-cat">${esc(opts.labels?.category ?? "Category")}</span><span class="r">${esc(opts.labels?.members ?? "Members")}</span><span></span></div>` : "";
  return `${head}<div class="rank-list">${channels.map((ch, i) => channelCard(ch, showRank ? i + 1 : void 0, opts.labels)).join("\n")}</div>`;
}
__name(channelGrid, "channelGrid");
function categorySidebar(counts) {
  return `<aside class="side"><h2>Categories</h2><nav>${CATEGORIES.map(
    (c) => `<a href="/category/${c.slug}">${esc(c.name)}${counts ? `<small>${(counts.get(c.slug) ?? 0).toLocaleString("en-US")}</small>` : ""}</a>`
  ).join("")}</nav><a class="side-submit" href="/submit">Submit a channel</a></aside>`;
}
__name(categorySidebar, "categorySidebar");
function categoryPills(counts) {
  return `<div class="pills">${CATEGORIES.map(
    (c) => `<a class="pill" href="/category/${c.slug}">${esc(c.name)}${counts ? ` <small>${counts.get(c.slug) ?? 0}</small>` : ""}</a>`
  ).join("")}</div>`;
}
__name(categoryPills, "categoryPills");
function tagPills(tags) {
  return `<div class="tags">${tags.map((t) => `<a class="pill" href="/tag/${esc(t)}">${esc(tagLabel(t))}</a>`).join("")}</div>`;
}
__name(tagPills, "tagPills");
function breadcrumbJsonLd(env, items, lang = "en") {
  const origin = siteOrigin(env);
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    inLanguage: lang,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${origin}${item.path}`
    }))
  };
}
__name(breadcrumbJsonLd, "breadcrumbJsonLd");
function itemListJsonLd(env, channels, lang = "en") {
  const origin = siteOrigin(env);
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    inLanguage: lang,
    itemListElement: channels.map((ch, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: ch.title,
      url: `${origin}/channel/${ch.slug}`
    }))
  };
}
__name(itemListJsonLd, "itemListJsonLd");
function pager(basePath, page, totalPages) {
  if (totalPages <= 1)
    return "";
  const prev = page > 1 ? `<a class="pill" href="${basePath}?page=${page - 1}">\u2190 Previous</a>` : "";
  const next = page < totalPages ? `<a class="pill" href="${basePath}?page=${page + 1}">Next \u2192</a>` : "";
  return `<div class="pager">${prev}<span>Page ${page} of ${totalPages}</span>${next}</div>`;
}
__name(pager, "pager");
function postList(posts, channel, opts = {}) {
  if (posts.length === 0)
    return "";
  const rows = posts.map((post) => {
    const withChan = post;
    const username = channel?.username ?? withChan.channel_username ?? null;
    const lang = channel?.lang ?? withChan.channel_lang ?? "en";
    const langAttr = lang === "it" || lang === "de" ? ` lang="${esc(lang)}"` : "";
    const chanHead = opts.showChannel && withChan.channel_title ? `<a class="post-chan" href="/channel/${esc(post.slug)}">${esc(withChan.channel_title)}</a>${username ? `<span class="mono">@${esc(username)}</span>` : ""}` : "";
    const views = post.views > 0 ? `<span class="mono">${post.views.toLocaleString("en-US")} views</span>` : "";
    const open = username ? `<a class="post-open" href="https://t.me/${esc(username)}/${post.tg_msg_id}" rel="nofollow ugc noopener" target="_blank">Open post</a>` : "";
    return `<article class="post"${langAttr}>
<div class="post-meta">${chanHead}<time class="mono" datetime="${esc(post.published_at)}">${esc(formatDateEn(post.published_at))}</time>${views}${open}</div>
<p>${esc(truncateForDisplay(post.excerpt))}</p>
</article>`;
  });
  return `<div class="post-list">${rows.join("\n")}</div>`;
}
__name(postList, "postList");

// src/auth.ts
var SESSION_COOKIE = "tg_session";
var OAUTH_STATE_COOKIE = "tg_oauth_state";
var SESSION_DAYS = 365;
var MAGIC_MINUTES = 30;
var tablesReady = null;
function ensureAuthTables(db) {
  if (!tablesReady) {
    tablesReady = (async () => {
      try {
        const probe = await db.prepare(
          "SELECT COUNT(*) AS n FROM sqlite_master WHERE type IN ('table','index') AND name IN ('users','sessions','login_tokens','saved_channels','idx_users_telegram_id')"
        ).first();
        const cols = await db.prepare("SELECT COUNT(*) AS n FROM pragma_table_info('users') WHERE name IN ('telegram_id','telegram_username')").first().catch(() => null);
        if (Number(probe?.n ?? 0) >= 5 && Number(cols?.n ?? 0) >= 2)
          return;
      } catch {
      }
      const stmts = [
        `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, google_sub TEXT UNIQUE, name TEXT NOT NULL DEFAULT '', avatar_url TEXT, created_at TEXT NOT NULL, last_login_at TEXT)`,
        `CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires_at TEXT NOT NULL, created_at TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS login_tokens (token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT, created_at TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS saved_channels (user_id INTEGER NOT NULL, channel_id INTEGER NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (user_id, channel_id))`
      ];
      for (const sql of stmts)
        await db.prepare(sql).run();
      for (const sql of [
        `ALTER TABLE users ADD COLUMN telegram_id INTEGER`,
        `ALTER TABLE users ADD COLUMN telegram_username TEXT`,
        `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id) WHERE telegram_id IS NOT NULL`
      ]) {
        try {
          await db.prepare(sql).run();
        } catch {
        }
      }
    })().catch((err) => {
      tablesReady = null;
      throw err;
    });
  }
  return tablesReady;
}
__name(ensureAuthTables, "ensureAuthTables");
function randomToken(bytes = 32) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return btoa(String.fromCharCode(...buf)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(randomToken, "randomToken");
async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(sha256Hex, "sha256Hex");
function cookieValue(header, name) {
  if (!header)
    return null;
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name)
      return decodeURIComponent(rest.join("="));
  }
  return null;
}
__name(cookieValue, "cookieValue");
function sessionCookie(token, secure) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure ? "; Secure" : ""}`;
}
__name(sessionCookie, "sessionCookie");
function clearCookie(name, secure) {
  return `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`;
}
__name(clearCookie, "clearCookie");
async function upsertUser(db, input, nowIso) {
  await ensureAuthTables(db);
  const email = input.email.trim().toLowerCase();
  let user = input.googleSub ? await db.prepare("SELECT * FROM users WHERE google_sub = ?").bind(input.googleSub).first() : null;
  if (!user)
    user = await db.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
  if (user) {
    await db.prepare(
      `UPDATE users SET email = ?, google_sub = COALESCE(?, google_sub),
         name = CASE WHEN ? != '' THEN ? ELSE name END,
         avatar_url = COALESCE(?, avatar_url), last_login_at = ? WHERE id = ?`
    ).bind(
      email,
      input.googleSub ?? null,
      input.name ?? "",
      input.name ?? "",
      input.avatarUrl ?? null,
      nowIso,
      user.id
    ).run();
    return { ...user, email, last_login_at: nowIso };
  }
  const res = await db.prepare(
    "INSERT INTO users (email, google_sub, name, avatar_url, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).bind(email, input.googleSub ?? null, input.name ?? "", input.avatarUrl ?? null, nowIso, nowIso).run();
  const id = Number(res.meta?.last_row_id ?? 0);
  const created = await db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first();
  if (!created)
    throw new Error("user insert failed");
  return created;
}
__name(upsertUser, "upsertUser");
async function createSession(db, userId, now) {
  await ensureAuthTables(db);
  const token = randomToken();
  const expires = new Date(now.getTime() + SESSION_DAYS * 864e5).toISOString();
  await db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").bind(await sha256Hex(token), userId, expires, now.toISOString()).run();
  return token;
}
__name(createSession, "createSession");
async function userFromSession(db, token, now) {
  if (!token)
    return null;
  await ensureAuthTables(db);
  const row = await db.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`
  ).bind(await sha256Hex(token), now.toISOString()).first();
  return row ?? null;
}
__name(userFromSession, "userFromSession");
async function destroySession(db, token) {
  if (!token)
    return;
  await ensureAuthTables(db);
  await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256Hex(token)).run();
}
__name(destroySession, "destroySession");
async function createMagicToken(db, email, now) {
  await ensureAuthTables(db);
  const token = randomToken();
  const expires = new Date(now.getTime() + MAGIC_MINUTES * 6e4).toISOString();
  await db.prepare("INSERT INTO login_tokens (token_hash, email, expires_at, used_at, created_at) VALUES (?, ?, ?, NULL, ?)").bind(await sha256Hex(token), email.trim().toLowerCase(), expires, now.toISOString()).run();
  return token;
}
__name(createMagicToken, "createMagicToken");
async function consumeMagicToken(db, token, now) {
  await ensureAuthTables(db);
  const hash = await sha256Hex(token);
  const row = await db.prepare(
    "SELECT email FROM login_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?"
  ).bind(hash, now.toISOString()).first();
  if (!row)
    return null;
  await db.prepare("UPDATE login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL").bind(now.toISOString(), hash).run();
  return row.email;
}
__name(consumeMagicToken, "consumeMagicToken");
async function toggleSavedChannel(db, userId, channelId, nowIso) {
  await ensureAuthTables(db);
  const existing = await db.prepare(
    "SELECT 1 AS x FROM saved_channels WHERE user_id = ? AND channel_id = ?"
  ).bind(userId, channelId).first();
  if (existing) {
    await db.prepare("DELETE FROM saved_channels WHERE user_id = ? AND channel_id = ?").bind(userId, channelId).run();
    return false;
  }
  await db.prepare("INSERT INTO saved_channels (user_id, channel_id, created_at) VALUES (?, ?, ?)").bind(userId, channelId, nowIso).run();
  return true;
}
__name(toggleSavedChannel, "toggleSavedChannel");
async function isChannelSaved(db, userId, channelId) {
  await ensureAuthTables(db);
  const row = await db.prepare(
    "SELECT 1 AS x FROM saved_channels WHERE user_id = ? AND channel_id = ?"
  ).bind(userId, channelId).first();
  return Boolean(row);
}
__name(isChannelSaved, "isChannelSaved");
async function listSavedChannels(db, userId) {
  await ensureAuthTables(db);
  const { results } = await db.prepare(
    `SELECT c.* FROM saved_channels s JOIN channels c ON c.id = s.channel_id
     WHERE s.user_id = ? AND c.status = 'active' ORDER BY s.created_at DESC`
  ).bind(userId).all();
  return results ?? [];
}
__name(listSavedChannels, "listSavedChannels");
async function verifyTelegramLogin(params, botToken, now) {
  const hash = params.hash ?? "";
  const authDate = Number(params.auth_date ?? 0);
  if (!/^[0-9a-f]{64}$/i.test(hash) || !params.id || !authDate)
    return false;
  const age = now.getTime() / 1e3 - authDate;
  if (age > 86400 || age < -300)
    return false;
  const check = Object.keys(params).filter((k) => k !== "hash" && k !== "next").sort().map((k) => `${k}=${params[k]}`).join("\n");
  const secret = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(botToken));
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(check));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  let diff = hex.length ^ hash.length;
  for (let i = 0; i < Math.min(hex.length, hash.length); i++)
    diff |= hex.charCodeAt(i) ^ hash.toLowerCase().charCodeAt(i);
  return diff === 0;
}
__name(verifyTelegramLogin, "verifyTelegramLogin");
async function upsertTelegramUser(db, input, nowIso) {
  await ensureAuthTables(db);
  const email = `tg${input.telegramId}@telegram.tgrank.xyz`;
  let user = await db.prepare("SELECT * FROM users WHERE telegram_id = ?").bind(input.telegramId).first();
  if (!user)
    user = await db.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
  if (user) {
    await db.prepare(
      `UPDATE users SET telegram_id = ?, telegram_username = ?,
         name = CASE WHEN ? != '' THEN ? ELSE name END,
         avatar_url = COALESCE(?, avatar_url), last_login_at = ? WHERE id = ?`
    ).bind(
      input.telegramId,
      input.username ?? null,
      input.name ?? "",
      input.name ?? "",
      input.avatarUrl ?? null,
      nowIso,
      user.id
    ).run();
    return { ...user, telegram_id: input.telegramId, telegram_username: input.username ?? null };
  }
  const res = await db.prepare(
    "INSERT INTO users (email, telegram_id, telegram_username, name, avatar_url, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(
    email,
    input.telegramId,
    input.username ?? null,
    input.name ?? "",
    input.avatarUrl ?? null,
    nowIso,
    nowIso
  ).run();
  const id = Number(res.meta?.last_row_id ?? 0);
  const created = await db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first();
  if (!created)
    throw new Error("user insert failed");
  return created;
}
__name(upsertTelegramUser, "upsertTelegramUser");
var b64url = /* @__PURE__ */ __name((bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "b64url");
var unb64url = /* @__PURE__ */ __name((s) => {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=");
  return Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
}, "unb64url");
async function hmacB64(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return b64url(new Uint8Array(sig));
}
__name(hmacB64, "hmacB64");
async function signOAuthState(secret, nonce, next, now) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({
    n: nonce,
    next,
    exp: Math.floor(now.getTime() / 1e3) + 600
  })));
  return `v1.${payload}.${await hmacB64(secret, `v1.${payload}`)}`;
}
__name(signOAuthState, "signOAuthState");
async function verifyOAuthState(secret, state, now) {
  const [v, payload, sig] = state.split(".");
  if (v !== "v1" || !payload || !sig)
    return null;
  const want = await hmacB64(secret, `v1.${payload}`);
  let diff = want.length ^ sig.length;
  for (let i = 0; i < Math.min(want.length, sig.length); i++) {
    diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  }
  if (diff !== 0)
    return null;
  try {
    const data = JSON.parse(new TextDecoder().decode(unb64url(payload)));
    const nowSec = Math.floor(now.getTime() / 1e3);
    if (!data.n || !data.exp || data.exp < nowSec || data.exp > nowSec + 900)
      return null;
    return { nonce: data.n, next: data.next ?? "/dashboard" };
  } catch {
    return null;
  }
}
__name(verifyOAuthState, "verifyOAuthState");
function decodeGoogleIdToken(idToken, clientId, now) {
  const parts = idToken.split(".");
  if (parts.length !== 3)
    return null;
  try {
    const claims = JSON.parse(new TextDecoder().decode(unb64url(parts[1])));
    if (claims.aud !== clientId)
      return null;
    if (claims.iss !== "https://accounts.google.com" && claims.iss !== "accounts.google.com")
      return null;
    if (!claims.exp || claims.exp < Math.floor(now.getTime() / 1e3))
      return null;
    return claims;
  } catch {
    return null;
  }
}
__name(decodeGoogleIdToken, "decodeGoogleIdToken");

// src/turso.ts
function encodeArg(v) {
  if (v === null || v === void 0)
    return { type: "null" };
  if (typeof v === "boolean")
    return { type: "integer", value: v ? "1" : "0" };
  if (typeof v === "number") {
    return Number.isInteger(v) ? { type: "integer", value: String(v) } : { type: "float", value: v };
  }
  if (v instanceof Uint8Array) {
    let bin = "";
    for (const b of v)
      bin += String.fromCharCode(b);
    return { type: "blob", base64: btoa(bin) };
  }
  return { type: "text", value: String(v) };
}
__name(encodeArg, "encodeArg");
function decodeCell(cell) {
  if (!cell || cell.type === "null")
    return null;
  if (cell.type === "integer")
    return Number(cell.value);
  if (cell.type === "float")
    return Number(cell.value);
  if (cell.type === "blob") {
    const bin = atob(cell.base64 ?? "");
    return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  }
  return cell.value ?? null;
}
__name(decodeCell, "decodeCell");
var TursoStatement = class {
  constructor(exec, sql, args = []) {
    this.exec = exec;
    this.sql = sql;
    this.args = args;
  }
  bind(...values) {
    return new TursoStatement(this.exec, this.sql, values);
  }
  async first() {
    const { rows } = await this.exec(this.sql, this.args);
    return rows[0] ?? null;
  }
  async all() {
    const { rows, changes, lastRowId } = await this.exec(this.sql, this.args);
    return { results: rows, success: true, meta: { changes, last_row_id: lastRowId } };
  }
  async run() {
    const { changes, lastRowId } = await this.exec(this.sql, this.args);
    return { success: true, meta: { changes, last_row_id: lastRowId }, results: [] };
  }
  /** Internal: raw execution for batch(). */
  _run() {
    return this.exec(this.sql, this.args);
  }
};
__name(TursoStatement, "TursoStatement");
function createTursoDb(url, authToken, fetchFn = fetch) {
  const base = url.trim().replace(/^libsql:\/\//, "https://").replace(/\/$/, "");
  async function pipeline(stmts) {
    const res = await fetchFn(`${base}/v2/pipeline`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${authToken.trim()}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        requests: [
          ...stmts.map((s) => ({
            type: "execute",
            stmt: { sql: s.sql, args: s.args.map(encodeArg) }
          })),
          { type: "close" }
        ]
      })
    });
    if (!res.ok)
      throw new Error(`Turso HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    const out = [];
    for (const r of data.results ?? []) {
      if (r.type === "error")
        throw new Error(`Turso SQL error: ${r.error?.message ?? "unknown"}`);
      if (r.response?.type !== "execute")
        continue;
      const result = r.response.result;
      const cols = (result.cols ?? []).map((c) => c.name);
      const rows = (result.rows ?? []).map((row) => {
        const obj = {};
        cols.forEach((name, i) => obj[name] = decodeCell(row[i]));
        return obj;
      });
      out.push({
        rows,
        changes: Number(result.affected_row_count ?? 0),
        lastRowId: Number(result.last_insert_rowid ?? 0)
      });
    }
    return out;
  }
  __name(pipeline, "pipeline");
  const execOne = /* @__PURE__ */ __name(async (sql, args) => (await pipeline([{ sql, args }]))[0] ?? { rows: [], changes: 0, lastRowId: 0 }, "execOne");
  const db = {
    prepare(sql) {
      return new TursoStatement(execOne, sql);
    },
    async batch(statements) {
      const prepared = statements.map((s) => ({ sql: s.sql, args: s.args }));
      const results = await pipeline(prepared);
      return results.map((r) => ({
        success: true,
        results: r.rows,
        meta: { changes: r.changes, last_row_id: r.lastRowId }
      }));
    },
    async exec(sql) {
      await execOne(sql, []);
      return { count: 1, duration: 0 };
    },
    dump: async () => new ArrayBuffer(0),
    withSession: () => db
  };
  return db;
}
__name(createTursoDb, "createTursoDb");

// src/env.ts
var cached = null;
function resolveEnv(env) {
  const url = env.TURSO_DATABASE_URL?.trim();
  const token = env.TURSO_AUTH_TOKEN?.trim();
  if (!url || !token)
    return env;
  const key = `${url}|${token.slice(0, 8)}`;
  if (!cached || cached.key !== key) {
    cached = { key, db: createTursoDb(url, token) };
  }
  return { ...env, DB: cached.db };
}
__name(resolveEnv, "resolveEnv");

// src/migrate.ts
var MIGRATE_TABLES = [
  "channels",
  "users",
  "channel_posts",
  "channel_snapshots",
  "sessions",
  "login_tokens",
  "saved_channels"
];
var MIGRATE_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS channels (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id INTEGER NOT NULL UNIQUE,
    username TEXT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    invite_link TEXT,
    member_count INTEGER NOT NULL DEFAULT 0,
    photo_file_id TEXT,
    category TEXT NOT NULL DEFAULT 'community',
    tags TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    clicks INTEGER NOT NULL DEFAULT 0,
    last_active_at TEXT,
    last_refreshed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    is_nsfw INTEGER NOT NULL DEFAULT 0,
    verified INTEGER NOT NULL DEFAULT 0,
    lang TEXT NOT NULL DEFAULT 'en',
    last_verified_at TEXT,
    country_code TEXT,
    posts_synced_at TEXT,
    added_by_tg_id INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    google_sub TEXT UNIQUE,
    name TEXT NOT NULL DEFAULT '',
    avatar_url TEXT,
    created_at TEXT NOT NULL,
    last_login_at TEXT,
    telegram_id INTEGER,
    telegram_username TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS channel_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel_id INTEGER NOT NULL,
    slug TEXT NOT NULL,
    tg_msg_id INTEGER NOT NULL,
    excerpt TEXT NOT NULL,
    views INTEGER NOT NULL DEFAULT 0,
    published_at TEXT NOT NULL,
    UNIQUE (channel_id, tg_msg_id)
  )`,
  `CREATE TABLE IF NOT EXISTS channel_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel_id INTEGER,
    slug TEXT NOT NULL,
    member_count INTEGER NOT NULL DEFAULT 0,
    captured_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS login_tokens (
    token_hash TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS saved_channels (
    user_id INTEGER NOT NULL REFERENCES users(id),
    channel_id INTEGER NOT NULL REFERENCES channels(id),
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, channel_id)
  )`,
  // Indexes: migrations 0001/0002/0003/0005/0006/0007, all IF NOT EXISTS.
  `CREATE INDEX IF NOT EXISTS idx_channels_status_members ON channels (status, member_count DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_channels_status_created ON channels (status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_channels_category ON channels (status, category, member_count DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_channels_username ON channels (username)`,
  `CREATE INDEX IF NOT EXISTS idx_snapshots_slug_captured ON channel_snapshots (slug, captured_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_channels_nsfw ON channels (status, is_nsfw, member_count DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_posts_published ON channel_posts (published_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_posts_channel_published ON channel_posts (channel_id, published_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_posts_slug_published ON channel_posts (slug, published_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_channels_country ON channels (status, country_code, member_count DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_channels_posts_sync ON channels (status, is_nsfw, posts_synced_at ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_saved_user ON saved_channels (user_id, created_at DESC)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id) WHERE telegram_id IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS idx_channels_status_members_clicks ON channels (status, member_count DESC, clicks DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_channels_status_category_members_clicks ON channels (status, category, member_count DESC, clicks DESC, id ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_channels_lower_username ON channels (lower(username))`,
  `CREATE INDEX IF NOT EXISTS idx_channels_status_lower_country ON channels (status, lower(country_code), member_count DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_channels_status_lower_title ON channels (status, lower(title) ASC, slug ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_channels_status_updated ON channels (status, updated_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_snapshots_channel_captured_id ON channel_snapshots (channel_id, captured_at DESC, id DESC)`
];
async function tableColumns(db, table) {
  const { results } = await db.prepare(`SELECT name FROM pragma_table_info('${table}')`).all();
  return results.map((r) => r.name);
}
__name(tableColumns, "tableColumns");
async function rowCount(db, table) {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first();
  return Number(row?.n ?? 0);
}
__name(rowCount, "rowCount");
async function migrateD1ToTurso(source, dest, opts = {}) {
  const pageSize = Math.min(Math.max(opts.pageSize ?? 200, 1), 500);
  await dest.batch(MIGRATE_SCHEMA.map((sql) => dest.prepare(sql)));
  if (opts.wipe) {
    const reversed = [...MIGRATE_TABLES].reverse();
    await dest.batch(reversed.map((t) => dest.prepare(`DELETE FROM ${t}`)));
  }
  const tables = [];
  let totalCopied = 0;
  for (const table of MIGRATE_TABLES) {
    const srcCols = await tableColumns(source, table);
    if (srcCols.length === 0) {
      tables.push({ table, source_rows: 0, copied_rows: 0, dest_rows: await rowCount(dest, table), skipped: "not in source" });
      continue;
    }
    const destCols = new Set(await tableColumns(dest, table));
    const cols = srcCols.filter((c) => destCols.has(c));
    const sourceRows = await rowCount(source, table);
    const placeholders = cols.map(() => "?").join(", ");
    const insertSql = `INSERT OR REPLACE INTO ${table} (${cols.join(", ")}) VALUES (${placeholders})`;
    let copied = 0;
    for (let offset = 0; offset < sourceRows; offset += pageSize) {
      const { results } = await source.prepare(`SELECT ${cols.join(", ")} FROM ${table} ORDER BY rowid LIMIT ? OFFSET ?`).bind(pageSize, offset).all();
      if (results.length === 0)
        break;
      await dest.batch(
        results.map((row) => dest.prepare(insertSql).bind(...cols.map((c) => row[c] ?? null)))
      );
      copied += results.length;
    }
    tables.push({
      table,
      source_rows: sourceRows,
      copied_rows: copied,
      dest_rows: await rowCount(dest, table)
    });
    totalCopied += copied;
  }
  const ok = tables.every((t) => t.dest_rows >= t.source_rows && t.copied_rows === t.source_rows);
  return { ok, wiped: !!opts.wipe, tables, total_copied: totalCopied };
}
__name(migrateD1ToTurso, "migrateD1ToTurso");
async function tableCounts(db) {
  const out = {};
  for (const table of MIGRATE_TABLES) {
    try {
      out[table] = (await tableColumns(db, table)).length ? await rowCount(db, table) : null;
    } catch {
      out[table] = null;
    }
  }
  return out;
}
__name(tableCounts, "tableCounts");
function normalizeTursoUrl(raw2) {
  const trimmed = raw2.trim();
  const https = trimmed.replace(/^libsql:\/\//i, "https://");
  let url;
  try {
    url = new URL(https);
  } catch {
    return null;
  }
  if (url.protocol !== "https:")
    return null;
  if (!/^[a-z0-9-]+\.[a-z0-9-]+\.turso\.io$/i.test(url.hostname) && !url.hostname.endsWith(".turso.io")) {
    return null;
  }
  return `https://${url.hostname}`;
}
__name(normalizeTursoUrl, "normalizeTursoUrl");

// src/seed-data.ts
var LOCAL_SEED = [{ "username": "hamster_kombat", "title": "Hamster Kombat Announcement", "description": "Hamster Kombat game announcement channel.", "member_count": 18531133, "category": "gaming" }, { "username": "proxymtproto", "title": "Proxy MTProto", "description": "MTProto proxy servers for Telegram access.", "member_count": 11985332, "category": "tech-ai" }, { "username": "blumcrypto", "title": "Blum: All Crypto - One App", "description": "Blum crypto app announcements and updates.", "member_count": 11667056, "category": "crypto-trading" }, { "username": "telegramtips", "title": "Telegram Tips", "description": "Telegram features, freedom and privacy tips.", "member_count": 104e5, "category": "tech-ai" }, { "username": "durov", "title": "Pavel Durov", "description": "Founder and CEO of Telegram updates.", "member_count": 96e5, "category": "news-updates" }, { "username": "tapswapai", "title": "tapswap community", "description": "TapSwap gaming community channel.", "member_count": 9057409, "category": "gaming" }, { "username": "majors", "title": "Major Community", "description": "Major community channel on Telegram.", "member_count": 8910722, "category": "community" }, { "username": "telegram", "title": "Telegram News", "description": "The official Telegram news channel.", "member_count": 89e5, "category": "news-updates" }, { "username": "x_empire_holders", "title": "X Empire Community", "description": "Official X Empire channel announcements.", "member_count": 77e5, "category": "community" }, { "username": "notcoin", "title": "Notcoin Community", "description": "Notcoin gaming community channel.", "member_count": 7196066, "category": "gaming" }, { "username": "catapult_extreme", "title": "Catapult Extreme", "description": "Catapult Extreme gaming channel.", "member_count": 6951072, "category": "gaming" }, { "username": "seedupdates", "title": "SEED Updates", "description": "SEED community updates.", "member_count": 6545385, "category": "community" }, { "username": "Cats_housewtf", "title": "CATS Community", "description": "CATS Telegram native token community.", "member_count": 6368776, "category": "community" }, { "username": "premium", "title": "Telegram Premium", "description": "Telegram Premium subscription features and updates.", "member_count": 61e5, "category": "news-updates" }, { "username": "dogs_community", "title": "DOGS Community", "description": "Home of DOGS on TON; join the pack.", "member_count": 6e6, "category": "community" }, { "username": "dogs", "title": "DOGS Community", "description": "DOGS gaming community channel.", "member_count": 5981059, "category": "gaming" }, { "username": "gram", "title": "Gram of TON", "description": "Gram of TON crypto community channel.", "member_count": 5886358, "category": "crypto-trading" }, { "username": "tomarket_ai", "title": "Tomarket Announcement", "description": "Tomarket game announcement channel.", "member_count": 5356437, "category": "gaming" }, { "username": "the_signal_24", "title": "The Signal 24", "description": "Daily news and signal updates in English.", "member_count": 4896997, "category": "news-updates" }, { "username": "Getmodpcs", "title": "GETMODPC", "description": "PC software and tech downloads channel.", "member_count": 4188461, "category": "tech-ai" }, { "username": "TimeFarmChannel", "title": "Time Farm News", "description": "Time Farm game news and updates.", "member_count": 4182430, "category": "gaming" }, { "username": "degens_community", "title": "DeGENS Community", "description": "Gaming community channel.", "member_count": 3970721, "category": "gaming" }, { "username": "clayton", "title": "Clayton", "description": "Clayton gaming channel.", "member_count": 3931473, "category": "gaming" }, { "username": "keeper_en", "title": "Keeper News", "description": "Keeper news channel in English.", "member_count": 3928871, "category": "news-updates" }, { "username": "bums_official", "title": "Bum\u2019s Corner \u{1F4E6}", "description": "Gaming channel.", "member_count": 3779569, "category": "gaming" }, { "username": "dotcoincommunity", "title": "Dotcoin Community", "description": "Dotcoin gaming community channel.", "member_count": 3386106, "category": "gaming" }, { "username": "trendingapps", "title": "Trending Apps", "description": "Community-powered hub for Telegram apps.", "member_count": 33e5, "category": "tech-ai" }, { "username": "xempireapps", "title": "X Empire Apps", "description": "X Empire apps and gaming channel.", "member_count": 3286967, "category": "gaming" }, { "username": "Bitget_Wallet_Announcement", "title": "Bitget Wallet Announcements", "description": "Bitget Wallet official announcements.", "member_count": 3249909, "category": "crypto-trading" }, { "username": "walt_news", "title": "Walt News", "description": "Wallet and crypto news channel.", "member_count": 3249524, "category": "crypto-trading" }, { "username": "tiktokmodcloud", "title": "TikTokModCloud 2.0", "description": "TikTok mod community channel with English, Russian and Chinese chats.", "member_count": 3244715, "category": "entertainment" }, { "username": "catsdogs_community", "title": "Cats&Dogs", "description": "Choose your side and get FOOD to get loot.", "member_count": 3087964, "category": "community" }, { "username": "catizenann", "title": "Catizen Announcement", "description": "Catizen game announcements.", "member_count": 3082401, "category": "gaming" }, { "username": "binance_announcements", "title": "Binance Announcements", "description": "Binance listings and product news.", "member_count": 3027106, "category": "crypto-trading" }, { "username": "notpixel_channel", "title": "Not Pixel Channel", "description": "Not Pixel gaming channel.", "member_count": 2960077, "category": "gaming" }, { "username": "duckchainann", "title": "DuckChain Announcement", "description": "DuckChain official announcements.", "member_count": 2839103, "category": "crypto-trading" }, { "username": "pixelverse_xyz", "title": "Pixelverse.xyz News Channel", "description": "Pixelverse gaming news channel.", "member_count": 2732866, "category": "gaming" }, { "username": "tonstationgames", "title": "TON Station", "description": "TON Station games channel.", "member_count": 2667444, "category": "gaming" }, { "username": "hrumfam", "title": "Hrum Family", "description": "Hrum Family lifestyle community channel.", "member_count": 2606033, "category": "lifestyle" }, { "username": "token_1win", "title": "1win Token", "description": "1win Token crypto announcements.", "member_count": 2592703, "category": "crypto-trading" }, { "username": "iamalexfalcon", "title": "Alex Falcon", "description": "Alex Falcon crypto channel.", "member_count": 2580369, "category": "crypto-trading" }, { "username": "okxwalletannouncement", "title": "OKX Web3 Announcement", "description": "OKX Web3 wallet announcements.", "member_count": 2561275, "category": "crypto-trading" }, { "username": "sergeisergienkoen", "title": "Sergei Sergienko", "description": "Sergei Sergienko English channel.", "member_count": 2517286, "category": "community" }, { "username": "onestore_official", "title": "ONEstore Global", "description": "ONEstore product news, service updates and stories.", "member_count": 25e5, "category": "news-updates" }, { "username": "theTapCoins", "title": "TapCoins", "description": "TapCoins gaming channel.", "member_count": 2473173, "category": "gaming" }, { "username": "AI_TRADING_FOREX", "title": "ATF - AI Trading Forex", "description": "AI forex and crypto trading channel.", "member_count": 2468302, "category": "crypto-trading" }, { "username": "Binance_Moonbix_Announcements", "title": "Binance Moonbix Announcements", "description": "Binance Moonbix game announcements channel.", "member_count": 2428617, "category": "gaming" }, { "username": "money", "title": "Money - Crypto & Finance", "description": "Crypto and finance channel.", "member_count": 2420492, "category": "crypto-trading" }, { "username": "fabrika_channel", "title": "Fabrika AI Agents", "description": "AI agents are built here; chat with developers.", "member_count": 24e5, "category": "tech-ai" }, { "username": "TONKombatOfficial", "title": "TOK Kombat Official \u2694\uFE0F", "description": "TOK Kombat gaming channel.", "member_count": 2353986, "category": "gaming" }, { "username": "mathsbygaganpratap", "title": "Maths By Gagan Pratap", "description": "Maths education and exam preparation channel.", "member_count": 2290472, "category": "education" }, { "username": "PiAnnouncements", "title": "Pi Network", "description": "Pi Network official announcements.", "member_count": 2248939, "category": "crypto-trading" }, { "username": "app301", "title": "301 Community", "description": "301 community channel.", "member_count": 2187277, "category": "community" }, { "username": "CEXIO_Announcements", "title": "CEX.IO Official Community", "description": "CEX.IO official community announcements.", "member_count": 2152175, "category": "crypto-trading" }, { "username": "popcorn_today", "title": "Popcorn Today", "description": "Movies and entertainment updates.", "member_count": 2139803, "category": "entertainment" }, { "username": "Airdrop_Fam", "title": "Airdrop Fam", "description": "Crypto airdrop community channel.", "member_count": 2131408, "category": "crypto-trading" }, { "username": "catsgang", "title": "Cats Gang", "description": "Cats community channel.", "member_count": 21e5, "category": "community" }, { "username": "philgodlewskii4", "title": "Phil Godlewski 4.0", "description": "Phil Godlewski community channel.", "member_count": 2094506, "category": "community" }, { "username": "boinkersnews", "title": "Boinkers News", "description": "Boinkers game news and updates.", "member_count": 2041132, "category": "gaming" }, { "username": "mathsbyadityaranjan_vidyagram", "title": "Maths By Aditya Ranjan - (Vidyagram) \u{1F1EE}\u{1F1F3}", "description": "Maths education channel.", "member_count": 2026580, "category": "education" }, { "username": "dogiators", "title": "Dogiators Community", "description": "Dogiators gaming community channel.", "member_count": 2002583, "category": "gaming" }, { "username": "caps", "title": "Caps Community", "description": "Your gifts, your luck, your Caps.", "member_count": 1975615, "category": "community" }, { "username": "NewsPlayToEarn", "title": "Crypto Games and Telegram mini Apps", "description": "Crypto games and Telegram mini apps channel.", "member_count": 1935688, "category": "gaming" }, { "username": "cheatkott", "title": "CHEATKOTT - Your Daily News", "description": "Daily news channel in English.", "member_count": 1912964, "category": "news-updates" }, { "username": "lab_trade", "title": "LAB", "description": "LAB trading channel.", "member_count": 1878027, "category": "crypto-trading" }, { "username": "EAFC_PRIME", "title": "\u{1F3AE} EAFC27 | FC27 \u{1F3AE}", "description": "EA FC football gaming channel.", "member_count": 1862864, "category": "gaming" }, { "username": "xxcombox", "title": "Xcombo", "description": "Xcombo gaming channel.", "member_count": 1856933, "category": "gaming" }, { "username": "the_vertus", "title": "Hedgi News", "description": "Hedgi crypto news channel.", "member_count": 1836800, "category": "crypto-trading" }, { "username": "tech", "title": "Startups & Ventures", "description": "Startups, ventures and technology channel.", "member_count": 1826124, "category": "tech-ai" }, { "username": "CRYPTO_jokker", "title": "CRYPTO JOKER", "description": "Crypto trading and market channel.", "member_count": 1819259, "category": "crypto-trading" }, { "username": "venture", "title": "Venture Capital", "description": "Venture capital and startups channel.", "member_count": 1804953, "category": "tech-ai" }, { "username": "xdaoapp", "title": "XDAO Official Channel", "description": "XDAO official announcements.", "member_count": 1798718, "category": "crypto-trading" }, { "username": "gameechannel", "title": "GAMEE Community", "description": "Gaming community on Telegram, powered by the GMEE token.", "member_count": 17e5, "category": "gaming" }, { "username": "AnuragxCricket", "title": "Anurag Dwivedi \u{1F3CF}", "description": "Cricket sports channel.", "member_count": 1669645, "category": "lifestyle" }, { "username": "foruai_channel", "title": "ForU AI Channel", "description": "Building the trust layer for the AI economy.", "member_count": 16e5, "category": "tech-ai" }, { "username": "Loot_DealsX", "title": "Trending Loot Deals", "description": "Shopping deals, loot offers and discounts channel.", "member_count": 1564858, "category": "deals-offers" }, { "username": "bitget_announcements", "title": "Bitget Announcements", "description": "Bitget listings and campaigns.", "member_count": 1522996, "category": "crypto-trading" }, { "username": "city_holder", "title": "City Holder Official", "description": "City Holder game official channel.", "member_count": 1522121, "category": "gaming" }, { "username": "geminstitute", "title": "Gem Institute", "description": "Crypto research and gem institute channel.", "member_count": 1444353, "category": "crypto-trading" }, { "username": "perplexity", "title": "Discover \u2022 Tech News", "description": "World tech news by Perplexity; AI news driven by the community.", "member_count": 1407758, "category": "tech-ai" }, { "username": "nicegramwallet", "title": "Nicegram", "description": "Professional Telegram client for teams and business.", "member_count": 14e5, "category": "tech-ai" }, { "username": "parmar_ssc", "title": "PARMAR SSC", "description": "SSC exam education channel.", "member_count": 1376940, "category": "education" }, { "username": "insider_usa_news", "title": "INSIDER USA | News", "description": "English breaking-news channel covering American affairs, elections, economy and global events.", "member_count": 1234544, "category": "news-updates", "lang": "en", "country_code": "US" }, { "username": "leecherxxx", "title": "leecherxxx", "description": "Adults-only (18+) public channel.", "member_count": 122e4, "category": "adult" }, { "username": "Sport_HUB_football", "title": "Sports Hub | Football", "description": "Football news and sports channel.", "member_count": 1172146, "category": "lifestyle" }, { "username": "dealspoint", "title": "Deals point", "description": "Deals and shopping offers channel.", "member_count": 1142505, "category": "deals-offers" }, { "username": "meduzalive", "title": "\u041C\u0435\u0434\u0443\u0437\u0430 \u2014 LIVE", "description": "Main Telegram channel of Meduza, an independent newsroom.", "member_count": 1113422, "category": "news-updates" }, { "username": "ShoppersQuest", "title": "Shoppers Quest", "description": "Shopping deals and offers channel.", "member_count": 1099094, "category": "deals-offers" }, { "username": "Deals_Offerzone_Loots", "title": "Offerzone", "description": "Loot deals and shopping offers channel.", "member_count": 1097716, "category": "deals-offers" }, { "username": "INSIDER_UK_NEWS", "title": "INSIDER UK | News", "description": "UK-branded English breaking news, geopolitics and global affairs channel.", "member_count": 1063599, "category": "news-updates", "lang": "en", "country_code": "GB" }, { "username": "Football_Nigeria", "title": "Nigeria Football Hub", "description": "Nigeria football sports channel.", "member_count": 1035527, "category": "lifestyle" }, { "username": "rapiddeals_unlimited", "title": "Rapid Deals Unlimited", "description": "Rapid shopping deals and offers channel.", "member_count": 1003355, "category": "deals-offers" }, { "username": "notboredpuppies_news", "title": "Not Bored Puppies news", "description": "Not Bored Puppies news channel.", "member_count": 999e3, "category": "news-updates" }, { "username": "utkarshclasses", "title": "Utkarsh Classes", "description": "Classes and education channel.", "member_count": 963703, "category": "education" }, { "username": "CareerwillApp", "title": "Careerwill App", "description": "Career and exam education channel.", "member_count": 937013, "category": "education" }, { "username": "wizzwoods_game", "title": "Wizards Island", "description": "Pixel farm game integrating interchain capabilities with a SocialFi twist.", "member_count": 913e3, "category": "gaming" }, { "username": "novahubchannel", "title": "Nova Hub channel", "description": "Apps, tools, games and services in one place.", "member_count": 904e3, "category": "tech-ai" }, { "username": "plusmsgr", "title": "Plus Messenger official", "description": "Official Plus Messenger channel.", "member_count": 904e3, "category": "tech-ai" }, { "username": "amazingworldtravel", "title": "Amazing World and Travel", "description": "Travelling the world and how amazing our world is.", "member_count": 884454, "category": "lifestyle" }, { "username": "LETSLEARNSQUAD", "title": "Let\u2019s LEARN", "description": "Learning and education channel.", "member_count": 856977, "category": "education" }, { "username": "Offerzone_deals", "title": "Offerzone", "description": "Shopping offers and deals channel.", "member_count": 849452, "category": "deals-offers" }, { "username": "pornodrive", "title": "Pr00n", "description": "Adults-only (18+) public channel.", "member_count": 839115, "category": "adult" }, { "username": "raiding_party", "title": "Raiding Party", "description": "Raiding Party gaming community.", "member_count": 829055, "category": "gaming" }, { "username": "TrickXpert", "title": "Trick Xpert (Loots & Deals)", "description": "Loots, deals and shopping offers channel.", "member_count": 821563, "category": "deals-offers" }, { "username": "pandabuyfind", "title": "Pandabuy CnFans USFans Hacco Find\u{1F50E}\u{1F43C}", "description": "Shopping finds and product deals channel.", "member_count": 798112, "category": "deals-offers" }, { "username": "RankersGurukulLive", "title": "Rankers' Gurukul Official \u{1F534}", "description": "Education and exam preparation channel.", "member_count": 797530, "category": "education" }, { "username": "okxannouncements", "title": "OKX Announcements", "description": "Official OKX announcements channel for spot listings, trading campaigns and product updates.", "member_count": 794653, "category": "crypto-trading", "lang": "en" }, { "username": "exphub910", "title": "Exphub 9th & 10th", "description": "Education channel for 9th and 10th grade students.", "member_count": 776877, "category": "education" }, { "username": "brainedge_ai", "title": "Brainedge ($LEARN) - Announcement", "description": "Brainedge AI announcement channel.", "member_count": 772e3, "category": "tech-ai" }, { "username": "bbcpersian", "title": "BBCPersian", "description": "Official BBC Persian service channel on Telegram.", "member_count": 77e4, "category": "news-updates" }, { "username": "english_with_hanan", "title": "\u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0645\u0639 \u062D\u0646\u0627\u0646", "description": "English learning channel building foundations and developing skills.", "member_count": 755313, "category": "education" }, { "username": "Naija_Sports", "title": "Naija Sports Hub", "description": "Nigerian sports channel.", "member_count": 739806, "category": "lifestyle" }, { "username": "multfilimlar_multiklar_dramalar", "title": "Multfilmlar olami", "description": "New cartoons and animated series in HD in Uzbek.", "member_count": 717e3, "category": "entertainment" }, { "username": "sportscryptoinsider", "title": "Sports Insider", "description": "Sports insider channel.", "member_count": 715723, "category": "lifestyle" }, { "username": "open_academy_en", "title": "Open Academy | Skill a Day", "description": "Open Academy skills and learning channel.", "member_count": 709955, "category": "education" }, { "username": "coingraphnews", "title": "Coingraph News", "description": "General crypto market news.", "member_count": 707338, "category": "crypto-trading" }, { "username": "trust_announcements", "title": "Trust Wallet Announcements", "description": "Trust Wallet official announcements.", "member_count": 701330, "category": "crypto-trading" }, { "username": "loot_alerts", "title": "Loot Alerts", "description": "Loot deals alerts and shopping offers channel.", "member_count": 685297, "category": "deals-offers" }, { "username": "NimishaMam", "title": "English with Nimisha Bansal", "description": "English learning channel.", "member_count": 684858, "category": "education" }, { "username": "WatcherGuru", "title": "Watcher Guru", "description": "Watcher Guru gives you unparalleled, unbiased coverage of crypto & finance in real-time. @WatcherGuruChat", "member_count": 641788, "category": "crypto-trading", "lang": "en", "country_code": "US" }, { "username": "frensai", "title": "FrensAI: Realest Friend in Town!", "description": "AI companion app channel.", "member_count": 636e3, "category": "tech-ai" }, { "username": "aipost", "title": "AI Post - Artificial Intelligence", "description": "AI news source covering breakthroughs and emerging trends.", "member_count": 635e3, "category": "tech-ai" }, { "username": "Magixdeals_Magix", "title": "Magixdeals 2.0", "description": "Shopping deals and offers channel.", "member_count": 624631, "category": "deals-offers" }, { "username": "lucky_draw_master", "title": "Lucky Draw Master", "description": "Telegram viral marketing and channel growth tool channel.", "member_count": 610637, "category": "entertainment" }, { "username": "w2cFinds", "title": "W2CFinds\u{1F50D} Agentmall Hipobuy KaKobuy Find\u{1F30D}", "description": "Shopping finds and product deals channel.", "member_count": 598003, "category": "deals-offers" }, { "username": "dragonz_land_announcement", "title": "Dragonz Land Announcement", "description": "Dragonz Land game announcements.", "member_count": 590881, "category": "gaming" }, { "username": "EpicDiscountDeals_ED", "title": "Epic Discount Deals", "description": "Discount deals and shopping offers channel.", "member_count": 588467, "category": "deals-offers" }, { "username": "hiaimediaen", "title": "Hi, AI - Tech News", "description": "Writing about AI and the people behind it.", "member_count": 577e3, "category": "tech-ai" }, { "username": "deezermusicnews", "title": "Deezer Music Bot News", "description": "Official Deezer Music Bot news channel.", "member_count": 571e3, "category": "news-updates" }, { "username": "random_porn", "title": "Public Nudity", "description": "Adults-only (18+) public channel.", "member_count": 513080, "category": "adult" }, { "username": "contest", "title": "Telegram Contests", "description": "Telegram coding contests in Android Java, iOS Swift, JS and C/C++.", "member_count": 51e4, "category": "tech-ai" }, { "username": "drops_analytics", "title": "Drops Analytics", "description": "Accumulation and top-investor activity alerts.", "member_count": 506031, "category": "crypto-trading" }, { "username": "Sport_Llfe", "title": "Sport Life", "description": "Sport and healthy lifestyle channel.", "member_count": 495977, "category": "lifestyle" }, { "username": "GateOfficialNews", "title": "Gate News", "description": "Official Gate news channel for exchange listings, promotions, trading events and product updates.", "member_count": 491904, "category": "crypto-trading", "lang": "en" }, { "username": "crypto_pulse_report", "title": "Crypto Pulse Report", "description": "Bitcoin, Ethereum and exchange news.", "member_count": 488806, "category": "crypto-trading" }, { "username": "dealsvelocity", "title": "Deals Velocity", "description": "Deals and offers.", "member_count": 476800, "category": "deals-offers" }, { "username": "TradeOS_news", "title": "TradeOS News", "description": "AI decision engine for global markets.", "member_count": 445e3, "category": "tech-ai" }, { "username": "odezhda_stil_moda", "title": "\u041F\u043E \u043C\u043E\u0434\u0435 | \u0422\u0440\u0435\u043D\u0434\u044B 2026", "description": "Wardrobe inspiration and fashion trends.", "member_count": 437438, "category": "lifestyle" }, { "username": "clear_feed_media", "title": "Clear Feed", "description": "Clear Feed media and news channel.", "member_count": 437068, "category": "news-updates" }, { "username": "ssck666", "title": "\u7EC5\u58EB\u4ED3\u5E93\u300ENSFW\u300F", "description": "Adults-only (18+) public channel.", "member_count": 431e3, "category": "adult" }, { "username": "Naked_tiktok2", "title": "NAKED TikTok 18+", "description": "Adults-only (18+) public channel.", "member_count": 421560, "category": "adult" }, { "username": "moonplay_official", "title": "MoonPlay", "description": "MoonPlay gaming channel.", "member_count": 404796, "category": "gaming" }, { "username": "bitcoin_industry", "title": "Bitcoin Industry", "description": "Crypto industry headlines.", "member_count": 400371, "category": "crypto-trading" }, { "username": "counter_strike2", "title": "Counter-Strike 2", "description": "CS2 news, giveaways, highlights and settings tips.", "member_count": 397726, "category": "gaming" }, { "username": "DrAnshina", "title": "Dr.Anshina", "description": "Doctor and health channel.", "member_count": 392615, "category": "lifestyle" }, { "username": "bbcrussian", "title": "BBC News | \u0420\u0443\u0441\u0441\u043A\u0430\u044F \u0441\u043B\u0443\u0436\u0431\u0430", "description": "Official channel of the BBC Russian Service.", "member_count": 389612, "category": "news-updates" }, { "username": "FabrizioRomanoTG", "title": "Official Fabrizio Romano", "description": "Official channel of Italian football journalist Fabrizio Romano: transfer news, Here We Go alerts and confirmed deals in English. Note: username is FabrizioRomanoTG; @fabrizioromano is a separate ~15K channel.", "member_count": 389339, "category": "lifestyle", "lang": "en", "country_code": "IT" }, { "username": "AiWireMoney", "title": "AIWire - AI Tools & Money Opportunities", "description": "AI tools, workflows, automation and trends.", "member_count": 388e3, "category": "tech-ai" }, { "username": "middle_east_spectator", "title": "Middle East Spectator - MES", "description": "News and analysis on the Middle East.", "member_count": 386e3, "category": "news-updates" }, { "username": "mozo_news", "title": "Mozo AI Hub", "description": "Mozo AI Hub community channel.", "member_count": 382e3, "category": "tech-ai" }, { "username": "Dota2", "title": "Dota 2", "description": "Dota 2 news, guides, match schedules and giveaways.", "member_count": 381502, "category": "gaming" }, { "username": "series", "title": "Movies & Series", "description": "Movies, series, trailers and cinema news.", "member_count": 37e4, "category": "videos-media" }, { "username": "Bybit_Announcements", "title": "Bybit Announcements", "description": "Official Bybit announcements channel for listings, product updates, promotions and maintenance notices.", "member_count": 361887, "category": "crypto-trading", "lang": "en" }, { "username": "amazinglootsdealsoffers", "title": "AMAZING LOOTS DEALS OFFERS", "description": "Loot deals and offers.", "member_count": 36e4, "category": "deals-offers" }, { "username": "edge_gift", "title": "EDGE GIFT", "description": "Play and gifts channel.", "member_count": 346092, "category": "entertainment" }, { "username": "ebookroom", "title": "eBook Room", "description": "English ebooks and reading channel.", "member_count": 338e3, "category": "education" }, { "username": "lLiveFootball", "title": "Live Football", "description": "Football news and live updates.", "member_count": 331603, "category": "community" }, { "username": "ackinackinews", "title": "Acki Nacki Announcements", "description": "Acki Nacki official announcements.", "member_count": 329677, "category": "crypto-trading" }, { "username": "zuliasincensuraoriginal", "title": "ZuliaSinCensuraOriginal", "description": "Uncensored information instantly and in real time.", "member_count": 328545, "category": "entertainment" }, { "username": "official_dramabox", "title": "DramaBox - Free Daily Short Dramas", "description": "Daily short dramas and video series.", "member_count": 325272, "category": "videos-media" }, { "username": "cointelegraph", "title": "Cointelegraph", "description": "Official Telegram channel of Cointelegraph, delivering real-time cryptocurrency, blockchain, and Web3 news.", "member_count": 324455, "category": "crypto-trading", "lang": "en" }, { "username": "kulgi_kulgu_tiktok_instagram", "title": "FAQAT_KULGI Rasmiy", "description": "Funny pictures, videos, audios and jokes.", "member_count": 323e3, "category": "entertainment" }, { "username": "binancekillers", "title": "Binance Killers\xAE", "description": "Free crypto trading signals channel.", "member_count": 321e3, "category": "crypto-trading" }, { "username": "im_ksun_official", "title": "Im_ksun", "description": "Ksenia Prokhorova. Travel and lifestyle, Moscow.", "member_count": 317124, "category": "lifestyle" }, { "username": "whale_alert_io", "title": "Whale Alert", "description": "Large blockchain transactions as they happen.", "member_count": 294808, "category": "crypto-trading" }, { "username": "geopolitics_prime", "title": "Geopolitics Prime", "description": "Geopolitics news channel.", "member_count": 287e3, "category": "news-updates" }, { "username": "MinisteroSalute", "title": "Ministero della Salute", "description": "Ministry of Health channel.", "member_count": 279479, "category": "lifestyle" }, { "username": "thestraitstimes", "title": "The Straits Times", "description": "Latest news from Singapore and around the world.", "member_count": 271e3, "category": "news-updates" }, { "username": "English_Grammar_IELTS_TOEFL", "title": "English Grammar IELTS TOEFL", "description": "English grammar, IELTS and TOEFL exam preparation.", "member_count": 269362, "category": "education" }, { "username": "goldengoblinann", "title": "Golden Goblin Official", "description": "Golden Goblin game announcements.", "member_count": 261909, "category": "gaming" }, { "username": "Naughty_America_premiumz", "title": "Naughty America Premium", "description": "Adults-only (18+) public channel.", "member_count": 253430, "category": "adult" }, { "username": "wasulife", "title": "Wasu Mohammed", "description": "Entertainment channel by Wasu Mohammed.", "member_count": 252857, "category": "entertainment" }, { "username": "mothershipsg", "title": "Mothership", "description": "Singapore digital media: news, current affairs and entertainment.", "member_count": 247e3, "category": "news-updates" }, { "username": "thecryptoexpress", "title": "The Crypto Express", "description": "Daily charts and analysis.", "member_count": 238930, "category": "crypto-trading" }, { "username": "cricinformer", "title": "CricInformer", "description": "Best place for cricket info and stats.", "member_count": 232790, "category": "community" }, { "username": "announcements4everland", "title": "4EVERLAND Announcements", "description": "AI cloud platform for Web3 announcements.", "member_count": 23e4, "category": "tech-ai" }, { "username": "CoinMarketCapAnnouncements", "title": "CoinMarketCap Announcements", "description": "Official CoinMarketCap channel with crypto market updates, news and events.", "member_count": 228705, "category": "crypto-trading", "lang": "en" }, { "username": "Podcast_English_listening", "title": "English Podcasts", "description": "English listening podcasts channel.", "member_count": 228395, "category": "education" }, { "username": "books", "title": "Books Library", "description": "English books discovery channel.", "member_count": 228e3, "category": "education" }, { "username": "moneycontrolcom", "title": "Moneycontrol", "description": "Latest news and updates from Moneycontrol.com.", "member_count": 227e3, "category": "news-updates" }, { "username": "fashion_mur", "title": "MUR", "description": "Fashion channel.", "member_count": 202421, "category": "lifestyle" }, { "username": "mtprotoproxies", "title": "MTProto Proxies - Free Telegram Proxy Servers", "description": "Free MTProto proxy servers for Telegram.", "member_count": 201716, "category": "tech-ai" }, { "username": "wublockchainenglish", "title": "Wu Blockchain News", "description": "Crypto news with a focus on Asia by Colin Wu.", "member_count": 199294, "category": "crypto-trading" }, { "username": "tuckercarlsonnetwork", "title": "Tucker Carlson", "description": "Official Tucker Carlson channel.", "member_count": 198e3, "category": "news-updates" }, { "username": "klinkfinance", "title": "Klink Rewards Community", "description": "Klink rewards community channel.", "member_count": 190595, "category": "crypto-trading" }, { "username": "quackaiann", "title": "Quack AI Announcement", "description": "Quack AI announcement channel.", "member_count": 189e3, "category": "tech-ai" }, { "username": "nytimes", "title": "The New York Times", "description": "New York Times coverage from around the world.", "member_count": 188188, "category": "news-updates" }, { "username": "ddgeopolitics", "title": "DD Geopolitics", "description": "Geopolitics news transcending borders in a multipolar world.", "member_count": 188e3, "category": "news-updates" }, { "username": "bloomberg", "title": "Bloomberg", "description": "Verified Bloomberg channel with business and markets news, exclusives, live Q&As with reporters and podcasts, with a strong focus on Asia.", "member_count": 185895, "category": "news-updates", "lang": "en", "country_code": "US" }, { "username": "bitcoin", "title": "Bitcoin", "description": "Bitcoin news and information channel.", "member_count": 184310, "category": "crypto-trading" }, { "username": "web3_0glabs", "title": "0G official", "description": "0G decentralized AI Layer 1 ecosystem updates.", "member_count": 183e3, "category": "tech-ai" }, { "username": "lichi", "title": "LICHI", "description": "LICHI shopping and social channel.", "member_count": 182e3, "category": "entertainment" }, { "username": "usa_cg", "title": "American Crypto News", "description": "American crypto and market news.", "member_count": 179697, "category": "news-updates" }, { "username": "homeasy", "title": "HOMEASY - \u0438\u0434\u0435\u0438 \u0434\u043B\u044F \u0434\u043E\u043C\u0430", "description": "Interior ideas, home staging and decor.", "member_count": 179476, "category": "lifestyle" }, { "username": "BBCs_6MinuteEnglish", "title": "6 Minute English", "description": "BBC topical discussions to enrich vocabulary and improve listening skills.", "member_count": 172e3, "category": "education" }, { "username": "Idiomsland", "title": "Learn English Idioms", "description": "English idioms and phrases channel.", "member_count": 171244, "category": "education" }, { "username": "leitura_br", "title": "LEITURA BR", "description": "Reading tips, literary news, promotions and discount coupons.", "member_count": 17e4, "category": "entertainment" }, { "username": "thehackernews", "title": "The Hacker News", "description": "Breaking cybersecurity and hacking news.", "member_count": 169e3, "category": "tech-ai" }, { "username": "julianassangewiki", "title": "Julian Assange", "description": "WikiLeaks updates channel.", "member_count": 165e3, "category": "news-updates" }, { "username": "mygif", "title": "My Gif", "description": "GIF and media channel.", "member_count": 159944, "category": "videos-media" }, { "username": "Reddit", "title": "Reddit", "description": "Entertainment and positive media channel.", "member_count": 159880, "category": "videos-media" }, { "username": "botnews", "title": "BotNews", "description": "Official news about the Telegram Bot API.", "member_count": 158e3, "category": "tech-ai" }, { "username": "travelstoriesclub", "title": "\u041D\u0435 \u0441\u0438\u0434\u0438\u0442\u0441\u044F \u0434\u043E\u043C\u0430", "description": "Beautiful places, people and animals; travel with us.", "member_count": 156328, "category": "lifestyle" }, { "username": "plumenetwork", "title": "Plume", "description": "Plume Network official channel.", "member_count": 155393, "category": "crypto-trading" }, { "username": "idfofficial", "title": "Israel Defense Forces", "description": "Official IDF channel with real-time security updates.", "member_count": 155e3, "category": "news-updates" }, { "username": "bricsnews", "title": "BRICS News", "description": "Real-time coverage of BRICS news.", "member_count": 153e3, "category": "news-updates" }, { "username": "cinemagic_hd", "title": "Cinemagic HD - English Movies | Series", "description": "Film, TV and video media channel listed in the Telegram Register film & TV category.", "member_count": 149129, "category": "videos-media" }, { "username": "BadVirall", "title": "Bad Viral", "description": "Viral posts and media.", "member_count": 148363, "category": "videos-media" }, { "username": "Kingkong_Movie0", "title": "Action Movies Main Channel", "description": "Film, TV and video media channel listed in the Telegram Register film & TV category.", "member_count": 148343, "category": "videos-media" }, { "username": "pfff_boom", "title": "Pfff", "description": "Adults-only (18+) public channel.", "member_count": 148170, "category": "adult" }, { "username": "favouritemovie2", "title": "Netflix Movie", "description": "Film, TV and video media channel listed in the Telegram Register film & TV category.", "member_count": 147158, "category": "videos-media" }, { "username": "science", "title": "Science in telegram", "description": "Science that matters: AI, space, biotech, physics, future tech.", "member_count": 143720, "category": "education" }, { "username": "veloupdates", "title": "Velo News & Updates", "description": "Velo protocol news and updates.", "member_count": 142645, "category": "crypto-trading" }, { "username": "arsenal_london", "title": "Arsenal", "description": "Arsenal Football Club (London) news, updates and discussion.", "member_count": 141383, "category": "lifestyle", "lang": "en", "country_code": "GB" }, { "username": "whalebotalerts", "title": "WhaleBot Alerts", "description": "Price action, liquidations and social analytics.", "member_count": 140256, "category": "crypto-trading" }, { "username": "hashseerhq", "title": "HashSeer", "description": "HashSeer crypto channel.", "member_count": 139287, "category": "crypto-trading" }, { "username": "PepeMatter", "title": "ULTRA Pepe Lives Matter", "description": "Memes and entertainment channel listed in the Telegram Register memes & entertainment category.", "member_count": 138005, "category": "entertainment" }, { "username": "maincard_official", "title": "Maincard", "description": "Maincard sports and gaming channel.", "member_count": 137736, "category": "gaming" }, { "username": "oanntv", "title": "One America News Network", "description": "One America News Network (OANN) US national TV news channel updates.", "member_count": 136951, "category": "news-updates", "lang": "en", "country_code": "US" }, { "username": "Vocabulix", "title": "English Vocabulary", "description": "Visual English vocabulary lessons.", "member_count": 133919, "category": "education" }, { "username": "depin_app", "title": "DePIN Alliance App", "description": "DePIN Alliance app channel.", "member_count": 133826, "category": "tech-ai" }, { "username": "videos", "title": "Videos", "description": "Videos, trailers and film lists.", "member_count": 133e3, "category": "videos-media" }, { "username": "English_Language_IELTS_TOEFL", "title": "English Language IELTS TOEFL", "description": "English language learning for IELTS and TOEFL.", "member_count": 131764, "category": "education" }, { "username": "Grammar6", "title": "Learn English Grammar", "description": "English grammar lessons channel.", "member_count": 131193, "category": "education" }, { "username": "bingouniverse", "title": "Bingo Universe", "description": "Bingo Universe gaming channel.", "member_count": 125420, "category": "gaming" }, { "username": "ultimora", "title": "Breaking News - Ultimora.net", "description": "Italian breaking-news channel from Ultimora.net with fast national and world headlines.", "member_count": 122848, "category": "news-updates", "lang": "it", "country_code": "IT" }, { "username": "eronude", "title": "Home Porn", "description": "Adults-only (18+) public channel.", "member_count": 119420, "category": "adult" }, { "username": "PhrasalCards", "title": "English Phrasal Verbs", "description": "Phrasal verb cards with pictures and explanations.", "member_count": 117470, "category": "education" }, { "username": "vigilantfox", "title": "The Vigilant Fox \u{1F98A}", "description": "Independent US news and viral political clips channel by a healthcare professional turned journalist.", "member_count": 117081, "category": "news-updates", "lang": "en", "country_code": "US" }, { "username": "unfolded", "title": "unfolded.", "description": "Hand-curated market and DeFi insights.", "member_count": 115797, "category": "crypto-trading" }, { "username": "coinbureau", "title": "Coin Bureau", "description": "Macro, on-chain insights and altcoin research.", "member_count": 114374, "category": "crypto-trading" }, { "username": "cryptocapotg", "title": "CryptoCapo TG", "description": "Market calls from CryptoCapo.", "member_count": 113455, "category": "crypto-trading" }, { "username": "onfomo", "title": "FOMO Announcements", "description": "FOMO app announcements.", "member_count": 112588, "category": "crypto-trading" }, { "username": "kongsjungleroom", "title": "Kong's Jungle Room", "description": "Trader commentary from KongBTC.", "member_count": 109170, "category": "crypto-trading" }, { "username": "cnannouncements", "title": "ChangeNOW Announcements", "description": "ChangeNOW official announcements.", "member_count": 108930, "category": "crypto-trading" }, { "username": "wallpaper_channell1", "title": "Wallpapers Channel", "description": "Wallpapers and media channel.", "member_count": 105092, "category": "videos-media" }, { "username": "cryptoinnercircle", "title": "Crypto Inner Circle\xAE", "description": "Binance Futures trading signals.", "member_count": 101297, "category": "crypto-trading" }, { "username": "washingtonpost", "title": "The Washington Post", "description": "Official Washington Post channel sharing live news coverage.", "member_count": 1e5, "category": "news-updates" }, { "username": "news_crypto", "title": "Crypto News", "description": "Crypto news and market chatter.", "member_count": 99680, "category": "crypto-trading" }, { "username": "gomining", "title": "GoMining News", "description": "GoMining news and updates.", "member_count": 96244, "category": "crypto-trading" }, { "username": "MEXCofficialNews", "title": "MEXC Community Channel", "description": "Official MEXC community channel for new listings, events, campaigns and market updates.", "member_count": 93789, "category": "crypto-trading", "lang": "en" }, { "username": "itsallinenglish", "title": "Everything English - IELTS, Newspapers, Magazines", "description": "English learning, IELTS, newspapers and magazines.", "member_count": 9e4, "category": "education" }, { "username": "MemeHubOriginal", "title": "MemeHub", "description": "Meme hub channel.", "member_count": 88955, "category": "videos-media" }, { "username": "Funny_Memes_Jokes_English_Gifs", "title": "Memes Funny Jokes", "description": "Jokes, memes, funny facts and quotes, GIFs and short videos.", "member_count": 88121, "category": "videos-media" }, { "username": "ttzzdd6", "title": "Cosplay collection (18+)", "description": "Adult (18+) channel listed in the Telegram Register adult category.", "member_count": 87312, "category": "adult" }, { "username": "acgnsfws_s", "title": "ACG NSFW", "description": "Adult (18+) channel listed in the Telegram Register adult category.", "member_count": 87163, "category": "adult" }, { "username": "funny_videos_memes_clips_kaotic", "title": "Funny Videos | Viral Clips | Humor", "description": "Funny videos and memes.", "member_count": 87004, "category": "videos-media" }, { "username": "league_premier", "title": "Premier League", "description": "News on every Premier League game.", "member_count": 86560, "category": "lifestyle", "lang": "en", "country_code": "GB" }, { "username": "futanarihentai_r", "title": "ACG hentai", "description": "Adult (18+) channel listed in the Telegram Register adult category.", "member_count": 86526, "category": "adult" }, { "username": "yct_ss", "title": "Singing Hall ASMR", "description": "Adult (18+) channel listed in the Telegram Register adult category.", "member_count": 85638, "category": "adult" }, { "username": "SlangWords", "title": "English Slang Words", "description": "English slang words and terms.", "member_count": 85438, "category": "education" }, { "username": "onlylatinaaas", "title": "only latinas", "description": "Adult (18+) channel listed in the Telegram Register adult category.", "member_count": 85227, "category": "adult" }, { "username": "GayPornsCh", "title": "Gay Adult Channel", "description": "Adult (18+) channel listed in the Telegram Register adult category.", "member_count": 85216, "category": "adult" }, { "username": "NewThots", "title": "New Thots", "description": "Adult (18+) channel listed in the Telegram Register adult category.", "member_count": 85189, "category": "adult" }, { "username": "xvideoa", "title": "XVIDEOSS 18+", "description": "Adult (18+) channel listed in the Telegram Register adult category.", "member_count": 84801, "category": "adult" }, { "username": "DemonMikaFans", "title": "Demon Mika", "description": "Adult (18+) channel listed in the Telegram Register adult category.", "member_count": 83981, "category": "adult" }, { "username": "memee", "title": "Memee | Memes", "description": "Memes channel.", "member_count": 83938, "category": "videos-media" }, { "username": "aomhentaiheaven", "title": "Free Hentai Channel", "description": "Adult (18+) channel listed in the Telegram Register adult category.", "member_count": 83904, "category": "adult" }, { "username": "kucoin_news", "title": "KuCoin Announcement", "description": "Official KuCoin announcement channel for listings, campaigns, product updates and platform notices.", "member_count": 81510, "category": "crypto-trading", "lang": "en" }, { "username": "Nakamoto_Signals", "title": "Nakamoto Signals", "description": "Structured trade setups and signals.", "member_count": 80935, "category": "crypto-trading" }, { "username": "tcgforyou", "title": "Trading Crypto Guide", "description": "Technical and fundamental analysis.", "member_count": 72578, "category": "crypto-trading" }, { "username": "pilot3ainews", "title": "Pilot3 AI Official Announcements", "description": "Pilot3 AI official announcements.", "member_count": 71167, "category": "tech-ai" }, { "username": "powerloot", "title": "PowerLoot - Loot Deals & Offers", "description": "India price-drop and loot deals on Flipkart, Ajio, Myntra and more.", "member_count": 70400, "category": "deals-offers" }, { "username": "cryptocurrency_media", "title": "CRYPTO NEWS", "description": "Real-time crypto news since 2017.", "member_count": 69252, "category": "crypto-trading" }, { "username": "bnbchain", "title": "BNB Chain", "description": "BNB Chain official channel.", "member_count": 68735, "category": "crypto-trading" }, { "username": "OnlyFinance_Pro", "title": "Only Finance", "description": "Global finance: macro, central banks and liquidity.", "member_count": 66162, "category": "crypto-trading" }, { "username": "ieofficial", "title": "Interesting Engineering", "description": "Community for lovers of engineering, technology and science.", "member_count": 64890, "category": "tech-ai" }, { "username": "utopianleaks", "title": "Utopian Leaks", "description": "Adults-only (18+) public channel.", "member_count": 64550, "category": "adult" }, { "username": "ChartsSignalsTrading", "title": "Charts Signals Trading", "description": "Technical analysis and trade setups.", "member_count": 61812, "category": "crypto-trading" }, { "username": "EnglishDaybyDay", "title": "Advanced English Language", "description": "Advanced English language learning channel.", "member_count": 61670, "category": "education" }, { "username": "cryptonewss_eng", "title": "Crypto News", "description": "Short breaking crypto news posts.", "member_count": 59940, "category": "crypto-trading" }, { "username": "add_up", "title": "AddUp", "description": "AddUp community channel.", "member_count": 58658, "category": "community" }, { "username": "newlistingsfeed", "title": "New Listings Feed", "description": "New exchange listings feed.", "member_count": 58623, "category": "crypto-trading" }, { "username": "BitcoinInsightsDaily", "title": "Bitcoin Insights", "description": "Bitcoin as a macro asset: structure and liquidity.", "member_count": 57690, "category": "crypto-trading" }, { "username": "videoviralhq", "title": "video viral", "description": "Latest viral video collection.", "member_count": 56920, "category": "videos-media" }, { "username": "globaltechfamily", "title": "Global Tech Group", "description": "Global technology community channel.", "member_count": 56562, "category": "tech-ai" }, { "username": "cryptoquant_official", "title": "CryptoQuant", "description": "Exchange flows and on-chain alerts.", "member_count": 55182, "category": "crypto-trading" }, { "username": "inter", "title": "inter", "description": "Official Telegram channel of FC Internazionale Milano (Inter), with match and club updates.", "member_count": 53762, "category": "lifestyle", "lang": "it", "country_code": "IT" }, { "username": "Therealdrprofit", "title": "Dr.Profit", "description": "Bitcoin trading and analysis.", "member_count": 53065, "category": "crypto-trading" }, { "username": "classic_adult_films", "title": "Classic Porn 18+", "description": "Adults-only (18+) public channel.", "member_count": 52520, "category": "adult" }, { "username": "memeupnow", "title": "Meme Up", "description": "Memes and entertainment channel.", "member_count": 50308, "category": "entertainment" }, { "username": "BlackBlockMarkets", "title": "Black Block Markets", "description": "How capital moves across crypto markets.", "member_count": 47858, "category": "crypto-trading" }, { "username": "tether", "title": "Tether", "description": "Official Tether channel with company news, USDt stablecoin updates, investments and product announcements.", "member_count": 47779, "category": "crypto-trading", "lang": "en" }, { "username": "ilpost_official", "title": "il Post", "description": "Official Telegram channel of Italian publication il Post, with its news stories in sequence.", "member_count": 47654, "category": "news-updates", "lang": "it", "country_code": "IT" }, { "username": "cryptoresearch", "title": "Crypto Research", "description": "Crypto news and research on markets, regulation and technology.", "member_count": 46947, "category": "crypto-trading" }, { "username": "guardian", "title": "The Guardian", "description": "Latest coverage of the Russia-Ukraine war from The Guardian (UK).", "member_count": 45277, "category": "news-updates", "lang": "en", "country_code": "GB" }, { "username": "cryptonear", "title": "NEAR Protocol Official", "description": "Official NEAR Protocol community. NEAR is an open source platform for creators, communities and financial markets.", "member_count": 44261, "category": "crypto-trading", "lang": "en" }, { "username": "publicainews", "title": "PublicAI Announcements", "description": "PublicAI official announcements.", "member_count": 43711, "category": "tech-ai" }, { "username": "glassnode", "title": "Glassnode", "description": "On-chain market intelligence.", "member_count": 43706, "category": "crypto-trading" }, { "username": "joinfunporn", "title": "Porn Gallery", "description": "Adult gallery channel for users 18 and over.", "member_count": 43624, "category": "adult" }, { "username": "foreignagentintel", "title": "Foreign Agent Intel", "description": "Foreign affairs and intelligence news.", "member_count": 43515, "category": "news-updates" }, { "username": "Videos_funny_memes_gifs_english", "title": "Funny Videos", "description": "Funny videos, memes and GIFs in English.", "member_count": 43378, "category": "videos-media" }, { "username": "PL_PremierLeague", "title": "Premier League \u{1F3C6}", "description": "Premier League news, stats and transfer updates.", "member_count": 41271, "category": "lifestyle", "lang": "en", "country_code": "GB" }, { "username": "venomfrogsnews", "title": "Venom Frogs News", "description": "Venom Frogs game news.", "member_count": 41177, "category": "gaming" }, { "username": "Bitunix_Trades", "title": "Bitunix Trading Signals", "description": "Long and short signals for BTC, ETH and altcoins.", "member_count": 40899, "category": "crypto-trading" }, { "username": "shirogane_sama_cosplay", "title": "Shirogane-sama Cosplay", "description": "Adult cosplay channel for users 18 and over.", "member_count": 40536, "category": "adult" }, { "username": "YDCCommunity", "title": "YDC Sports Community", "description": "US sports community channel with free picks and betting insights across NFL, NBA, MLB and NHL.", "member_count": 40324, "category": "lifestyle", "lang": "en", "country_code": "US" }, { "username": "fatpigsignals", "title": "Fat Pig Signals", "description": "Trading studies and analysis.", "member_count": 40019, "category": "crypto-trading" }, { "username": "polygonofficial", "title": "Polygon Official Community", "description": "Official Polygon community. Polygon offers secure, fast, affordable and energy-efficient Ethereum scaling solutions for Web3 developers.", "member_count": 39763, "category": "crypto-trading", "lang": "en" }, { "username": "learn2tradenews", "title": "Learn 2 Trade", "description": "Pro trading news, trade alerts and technical analysis.", "member_count": 37289, "category": "crypto-trading" }, { "username": "repubblica", "title": "la Repubblica", "description": "Official channel of Italian national newspaper la Repubblica, sharing headlines and links to its reporting.", "member_count": 37052, "category": "news-updates", "lang": "it", "country_code": "IT" }, { "username": "lookonchain", "title": "Lookonchain", "description": "Official Lookonchain group tracking whale wallets, smart money and on-chain moves.", "member_count": 36632, "category": "crypto-trading", "lang": "en" }, { "username": "apod_telegram", "title": "NASA's Astronomy Picture of the Day", "description": "NASA APOD: a different astronomy image every day.", "member_count": 36413, "category": "education" }, { "username": "treenewsfeed", "title": "Tree News", "description": "Fast news feed from Tree News.", "member_count": 36355, "category": "crypto-trading" }, { "username": "ChatGPT_by_OpenAI", "title": "Chat GPT", "description": "English AI news and discussion channel covering ChatGPT, OpenAI and wider AI developments.", "member_count": 35613, "category": "tech-ai", "lang": "en", "country_code": "US" }, { "username": "relocateme", "title": "Relocate.Me - Jobs & Moving Abroad", "description": "Jobs abroad and relocation guides.", "member_count": 34861, "category": "education" }, { "username": "summertimesagaguide", "title": "Adult Games", "description": "Adult games channel for users 18 and over.", "member_count": 34347, "category": "adult" }, { "username": "AJENews_Official", "title": "Al Jazeera English", "description": "Your Voice. Your Story. Your Platform.", "member_count": 34201, "category": "news-updates", "lang": "en", "country_code": "QA" }, { "username": "physics", "title": "Physics", "description": "Physics works!", "member_count": 33037, "category": "education" }, { "username": "EngSkills", "title": "Advanced English Skills", "description": "Advanced English skills channel.", "member_count": 32494, "category": "education" }, { "username": "machinelearning_deeplearning", "title": "Artificial Intelligence", "description": "Machine learning and AI free resources: data science, deep learning, Python, TensorFlow and Keras.", "member_count": 32e3, "category": "tech-ai" }, { "username": "bayern_munich", "title": "Bayern Munchen", "description": "English-language Bayern Munich fan channel with club news, transfers and quotes. Not official.", "member_count": 31366, "category": "lifestyle", "lang": "en", "country_code": "DE" }, { "username": "fantasy_epl", "title": "Fantasy Premier League", "description": "Fantasy Premier League (FPL) tips, stats and Gameweek updates.", "member_count": 31e3, "category": "lifestyle", "lang": "en", "country_code": "GB" }, { "username": "pumpfun", "title": "Pump.fun", "description": "Official Pump.fun channel. Launch a coin that is instantly tradeable in one click for free.", "member_count": 30878, "category": "crypto-trading", "lang": "en" }, { "username": "fin_watch", "title": "Stock News", "description": "Stock market and finance news.", "member_count": 30872, "category": "news-updates" }, { "username": "changiairport", "title": "Travel & Lifestyle Deals by Changi!", "description": "Official Changi Airport account for travel, shopping and dining deals.", "member_count": 30803, "category": "lifestyle" }, { "username": "bbcLEn", "title": "BBC Learning English", "description": "BBC Learning English lessons.", "member_count": 29651, "category": "education" }, { "username": "coinswitch_updates", "title": "CoinSwitch Updates", "description": "CoinSwitch official updates.", "member_count": 28649, "category": "crypto-trading" }, { "username": "France24_en", "title": "FRANCE 24 English", "description": "The French international news channel live 24/7 from Paris.", "member_count": 28639, "category": "news-updates" }, { "username": "telgatherminigamesann", "title": "Telgather Global", "description": "Telgather mini games channel.", "member_count": 28434, "category": "gaming" }, { "username": "Memes_Jokes_English_Funny_Comedy", "title": "Memes and Jokes English", "description": "Daily English memes and jokes.", "member_count": 28150, "category": "entertainment" }, { "username": "Politische_Nachrichten", "title": "Politische Nachrichten \u{1F5DE}", "description": "German political and international news aggregator. FLAG: propaganda-heavy/alternative - forwards RTDE Nachrichten 24/7 and promotes @satellit_de; included because mainstream German news channels at 10k+ on Telegram are scarce.", "member_count": 28005, "category": "news-updates", "lang": "de", "country_code": "DE" }, { "username": "PancakeAnn", "title": "Pancake Announcements", "description": "Official Pancake Announcement Channel. Join community discussion in https://t.me/Pancake_Fi", "member_count": 27739, "category": "crypto-trading", "lang": "en" }, { "username": "raydiumprotocol", "title": "Raydium Protocol", "description": "Official Raydium community. Raydium is building onchain liquidity primitives powering the evolution of DeFi on Solana.", "member_count": 25758, "category": "crypto-trading", "lang": "en" }, { "username": "gooningparadise", "title": "Gooning Paradise", "description": "Adult channel for users 18 and over.", "member_count": 25455, "category": "adult" }, { "username": "shitpost", "title": "Shitpost", "description": "Memes and comedy channel.", "member_count": 25443, "category": "entertainment" }, { "username": "avalancheavax", "title": "Avalanche (Official)", "description": "Official Avalanche community chat for local events, news, ecosystem updates, memes and everything Avalanche.", "member_count": 25431, "category": "crypto-trading", "lang": "en" }, { "username": "cinemaclub18", "title": "Cinema Tharavadu", "description": "Cinema and movie channel.", "member_count": 25334, "category": "videos-media" }, { "username": "gang_wars_game", "title": "Gang Wars Announcement", "description": "Gang Wars game announcements.", "member_count": 25237, "category": "gaming" }, { "username": "CryptoVTrading", "title": "Crypto Trading", "description": "Crypto trades from BTC to altcoins.", "member_count": 25132, "category": "crypto-trading" }, { "username": "xiaomicircleindia", "title": "Xiaomi Circle India", "description": "Xiaomi news and community channel.", "member_count": 24510, "category": "tech-ai" }, { "username": "tourism", "title": "@tourism", "description": "Real world travel without the brochure: prices, people, places, contrasts.", "member_count": 24200, "category": "lifestyle" }, { "username": "the_block_crypto", "title": "The Block | Crypto News Feed", "description": "The Block's official Telegram feed for news articles.", "member_count": 24047, "category": "crypto-trading", "lang": "en", "country_code": "US" }, { "username": "whale_checker", "title": "Whale Checker", "description": "Large USDT and stablecoin transfer alerts.", "member_count": 23176, "category": "crypto-trading" }, { "username": "mcatfam", "title": "Mztacat Fam", "description": "Mztacat community channel.", "member_count": 22316, "category": "community" }, { "username": "unique_labz", "title": "Unique Labz", "description": "Unique Labz technology channel.", "member_count": 22119, "category": "tech-ai" }, { "username": "nba_nfl_mlb_basketball_bets", "title": "NFL | NBA | MLB | Basketball Picks", "description": "American sports picks channel covering NFL, NBA, MLB and basketball.", "member_count": 21944, "category": "lifestyle", "lang": "en", "country_code": "US" }, { "username": "Altcoin_News_Today", "title": "Altcoin News", "description": "Daily altcoin news, market trends and breaking news.", "member_count": 21379, "category": "crypto-trading" }, { "username": "qozij", "title": "Free Anonymous Dating", "description": "Anonymous dating community channel.", "member_count": 21379, "category": "community" }, { "username": "redotpayannouncement", "title": "RedotPay Official Channel", "description": "RedotPay official announcements.", "member_count": 21289, "category": "crypto-trading" }, { "username": "memekingdom_ke", "title": "Meme Kingdom", "description": "Memes and entertainment channel.", "member_count": 20106, "category": "entertainment" }, { "username": "alexanderquinn1", "title": "Alexander Quinn - Ascension Channel", "description": "Alexander Quinn lifestyle and ascension channel.", "member_count": 19801, "category": "lifestyle" }, { "username": "drgroupofficial", "title": "Dr. Edward Group", "description": "Health and wellness channel.", "member_count": 19461, "category": "lifestyle" }, { "username": "combotnews", "title": "Combot News", "description": "Combot news and updates.", "member_count": 18867, "category": "tech-ai" }, { "username": "coingecko", "title": "Coingecko", "description": "Official CoinGecko Telegram group for crypto prices, trending coins and market discussion.", "member_count": 18840, "category": "crypto-trading", "lang": "en" }, { "username": "dailyrealtimenews", "title": "RealTimeNews", "description": "Real time news updates.", "member_count": 18500, "category": "news-updates" }, { "username": "cisco", "title": "Cisco Channel", "description": "Cisco technology channel.", "member_count": 18276, "category": "tech-ai" }, { "username": "iguverse", "title": "IguVerse", "description": "IguVerse gaming channel.", "member_count": 18121, "category": "gaming" }, { "username": "foundconscious", "title": "Found Conscious", "description": "Consciousness and lifestyle channel.", "member_count": 18115, "category": "lifestyle" }, { "username": "hotlive18official", "title": "18HotLive Official NSFW", "description": "Adult live channel for users 18 and over.", "member_count": 18067, "category": "adult" }, { "username": "PumpFun_Trade_Tokens", "title": "PumpFun Trade Tokens", "description": "Pump.fun and Solana memecoin trades.", "member_count": 17945, "category": "crypto-trading" }, { "username": "godailyin", "title": "Go Crypto", "description": "Daily crypto updates channel.", "member_count": 17781, "category": "crypto-trading" }, { "username": "hackenai", "title": "Hacken Club Official Announcements", "description": "Hacken Club official announcements.", "member_count": 17055, "category": "tech-ai" }, { "username": "GrammarCards", "title": "Learn English Grammar", "description": "Learn English grammar with cards.", "member_count": 16205, "category": "education" }, { "username": "HTXGlobalAnnouncementChannel", "title": "HTX Announcements", "description": "Official HTX announcements channel for listings, earn products, campaigns and daily market updates.", "member_count": 15942, "category": "crypto-trading", "lang": "en" }, { "username": "CoinDeskGlobal", "title": "CoinDesk News", "description": "Real-time feed for the most trusted name in crypto news. Official channel for CoinDesk content.", "member_count": 15339, "category": "crypto-trading", "lang": "en", "country_code": "US" }, { "username": "DecryptNews", "title": "Decrypt", "description": "The Information Exchange: news, data and markets all in one place - decrypt.co", "member_count": 15314, "category": "crypto-trading", "lang": "en", "country_code": "US" }, { "username": "CryptoComOfficialAnnouncements", "title": "Crypto.com Announcements Channel", "description": "Official Crypto.com announcements channel for app campaigns, product updates and platform news.", "member_count": 15242, "category": "crypto-trading", "lang": "en" }, { "username": "airdropsdetectives", "title": "Airdrops Detectives", "description": "Crypto airdrop research channel.", "member_count": 14889, "category": "crypto-trading" }, { "username": "prompt", "title": "prompt \u{1F916} AI News", "description": "English AI news channel with short posts on new models, research, tools, industry deals and regulation.", "member_count": 14e3, "category": "tech-ai", "lang": "en", "country_code": "US" }, { "username": "tagesschau24", "title": "Tagesschau", "description": "German national news from Tagesschau (ARD) in German.", "member_count": 13635, "category": "news-updates", "lang": "de", "country_code": "DE" }, { "username": "neuigkeiten_de", "title": "Neuigkeiten\u2755", "description": "German international news channel. FLAG: pro-Russian/propaganda-leaning alternative news (e.g. Zakharova/USAID posts, InfoDefense-linked charity post); included because mainstream German news channels at 10k+ on Telegram are scarce.", "member_count": 12445, "category": "news-updates", "lang": "de", "country_code": "DE" }, { "username": "news_serie_a", "title": "Serie A Supporters", "description": "Italian Serie A football channel with fixtures, final results and transfer news.", "member_count": 12313, "category": "lifestyle", "lang": "it", "country_code": "IT" }, { "username": "Coinglass", "title": "CoinGlass.com", "description": "Professional cryptocurrency derivative data analysis platform.", "member_count": 11098, "category": "crypto-trading" }, { "username": "ispazio", "title": "iSpazio.net", "description": "Official channel of iSpazio.net, Italian Apple news covering iPhone, iPad, Mac and software. Member count is a rounded floor: source states Telegram reach of 11K+ subscribers.", "member_count": 11e3, "category": "tech-ai", "lang": "it", "country_code": "IT" }, { "username": "borussia_dortmund", "title": "Borussia Dortmund", "description": "English-language Borussia Dortmund FC fan page with club news and transfers. Not official.", "member_count": 10404, "category": "lifestyle", "lang": "en", "country_code": "DE" }, { "username": "cryptoslatenews", "title": "CryptoSlate News", "description": "Daily Bitcoin, Macro & Prediction Market News from CryptoSlate.", "member_count": 10019, "category": "crypto-trading", "lang": "en" }, { "username": "testingcatalog", "title": "AI News | TestingCatalog", "description": "Latest AI news on AI agents, model releases, tools, leaks and rumors.", "member_count": 9178, "category": "tech-ai" }, { "username": "violaclub", "title": "English by Viola", "description": "Educational channel devoted to learning English.", "member_count": 8672, "category": "education" }, { "username": "tuttoandroid", "title": "TuttoAndroid & TuttoTech", "description": "Official TuttoAndroid channel for Android and tech news, reviews and videos in Italian. Below the preferred 10k (8,600 measured 2026-12-08).", "member_count": 8600, "category": "tech-ai", "lang": "it", "country_code": "IT" }, { "username": "associated_press_news", "title": "Associated Press Top News AP", "description": "Associated Press top news.", "member_count": 7197, "category": "news-updates" }, { "username": "FashionandLuxuries", "title": "Fashion & lifestyle", "description": "Fashion blog and lifestyle channel.", "member_count": 5940, "category": "lifestyle" }, { "username": "gsmarenablog", "title": "GSMArena", "description": "Channel autoposting updates from GSMArena.", "member_count": 5400, "category": "tech-ai" }, { "username": "techcrunchcom", "title": "TechCrunch", "description": "Startup and technology news.", "member_count": 5367, "category": "tech-ai" }, { "username": "theraspberrypi", "title": "RaspberryPi", "description": "Raspberry Pi (UK) projects, tutorials, hardware and AI/LLM maker news.", "member_count": 3027, "category": "tech-ai", "lang": "en", "country_code": "GB" }, { "username": "foodwanderers", "title": "SG Wanderers - Let's Explore!", "description": "Food, travel and lifestyle experiences in Singapore and Malaysia.", "member_count": 1944, "category": "lifestyle" }, { "username": "heiseonline", "title": "heise online", "description": "German IT/tech and AI news from heise online. Unofficial channel per its description; below the preferred 10k threshold - included as the legitimate German tech option after WELT/SPIEGEL/BILD/Kicker searches found no active 10k+ German tech channel (larger German 'technology' result GrapheneAgenda is vaccine-conspiracy content, excluded).", "member_count": 1770, "category": "tech-ai", "lang": "de", "country_code": "DE" }, { "username": "thevergecom", "title": "The Verge", "description": "The latest tech news about hardware, apps and more.", "member_count": 0, "category": "tech-ai" }, { "username": "BBCWorldoffl", "title": "BBC News (World)", "description": "Global breaking news and international reporting from the BBC World News feed.", "member_count": 0, "category": "news-updates" }, { "username": "EnglishTipsandTools", "title": "English Tips & Tools", "description": "English learning tips and tools.", "member_count": 0, "category": "education" }, { "username": "Ingliztiliuzz", "title": "Improve Your English", "description": "All you need in English: IELTS, grammar and more.", "member_count": 0, "category": "education" }, { "username": "cnalatest", "title": "CNA", "description": "Latest news from CNA, Singapore and Asia.", "member_count": 0, "category": "news-updates" }];

// src/seed-local.ts
var seedPromise = null;
var SLUG_IN_CHUNK = 90;
function ensureSeededFromLocal(env) {
  if (!env.TURSO_DATABASE_URL?.trim() || !env.TURSO_AUTH_TOKEN?.trim()) {
    return Promise.resolve();
  }
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM channels").first();
        if ((row?.n ?? 0) >= LOCAL_SEED.length)
          return;
      } catch {
      }
      for (const stmt of MIGRATE_SCHEMA) {
        await env.DB.prepare(stmt).run();
      }
      const seedBySlug = /* @__PURE__ */ new Map();
      for (const row of LOCAL_SEED) {
        const slug = row.username.toLowerCase();
        if (!seedBySlug.has(slug))
          seedBySlug.set(slug, row);
      }
      const slugs = [...seedBySlug.keys()];
      const existing = /* @__PURE__ */ new Set();
      for (let i = 0; i < slugs.length; i += SLUG_IN_CHUNK) {
        const chunk = slugs.slice(i, i + SLUG_IN_CHUNK);
        const { results } = await env.DB.prepare(
          `SELECT slug FROM channels WHERE slug IN (${chunk.map(() => "?").join(",")})`
        ).bind(...chunk).all();
        for (const r of results)
          existing.add(r.slug);
      }
      const missing = slugs.filter((slug) => !existing.has(slug)).map((slug) => seedBySlug.get(slug));
      if (missing.length === 0)
        return;
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const inputs = missing.map((r) => {
        const category = CATEGORIES.some((x) => x.slug === r.category) ? r.category : categorize(r.title, r.username, r.description);
        return {
          username: r.username,
          title: r.title,
          description: r.description,
          member_count: r.member_count,
          category,
          tags: extractKeywords(r.title, r.username, r.description, category),
          lang: r.lang,
          country_code: r.country_code ?? null
        };
      });
      const { inserted } = await seedChannelsBatch(env.DB, inputs, nowIso);
      console.log(
        `seed-local: inserted ${inserted} missing channels (${existing.size} seed rows already live, ${slugs.length} unique seed usernames)`
      );
    })().catch((err) => {
      console.error("seed-local failed", err);
      seedPromise = null;
    });
  }
  return seedPromise;
}
__name(ensureSeededFromLocal, "ensureSeededFromLocal");

// src/adult-subcategories.ts
var ADULT_SUBCATEGORIES = [
  { slug: "best", name: "Adult", focus: "the highest-ranked adult channels overall, sorted by real subscriber count", keywords: ["adult", "18", "hot", "nsfw"] },
  { slug: "onlyfans", name: "OnlyFans", focus: "creator-run channels and official creator links \u2014 never leaked or pirated content", keywords: ["only", "fans", "creator", "latina", "mika", "carolina", "sisbela"] },
  { slug: "hot", name: "Hot", focus: "hot adult channels with the biggest audiences", keywords: ["hot", "thot", "sexy", "\u{1F525}"] },
  { slug: "nsfw", name: "NSFW", focus: "NSFW channels for adults 18 and over", keywords: ["nsfw", "18", "adult"] },
  { slug: "xxx", name: "XXX", focus: "XXX adult channels and official join links", keywords: ["xxx", "porn", "xvideo", "sex"] },
  { slug: "18-plus", name: "18+", focus: "18+ channels restricted to adult users", keywords: ["18", "adult"] },
  { slug: "adult-videos", name: "Adult Videos", focus: "adult video channels, from live feeds to homemade clips", keywords: ["video", "xvideo", "live", "homemade"] },
  { slug: "porn", name: "Porn", focus: "porn channels ranked by subscribers", keywords: ["porn", "xvideo"] },
  { slug: "free", name: "Free Adult", focus: "free adult channels you can join without paying", keywords: ["free", "hentai", "adult"] },
  { slug: "cosplay", name: "Cosplay", focus: "adult cosplay channels and creator collections", keywords: ["cosplay", "shirogane", "demon", "collection"] },
  { slug: "hentai", name: "Hentai", focus: "hentai and ACG adult channels", keywords: ["hentai", "acg", "futanari"] },
  { slug: "anime-nsfw", name: "Anime NSFW", focus: "anime and ACG NSFW channels", keywords: ["acg", "hentai", "anime", "cosplay"] },
  { slug: "asmr", name: "ASMR", focus: "adult ASMR and audio channels", keywords: ["asmr", "singing", "audio"] },
  { slug: "latina", name: "Latina", focus: "Latina creator and adult channels", keywords: ["latina", "carolina", "sanchez"] },
  { slug: "gay", name: "Gay Adult", focus: "gay adult channels", keywords: ["gay"] },
  { slug: "live", name: "Adult Live", focus: "adult live channels and live-show updates", keywords: ["live", "hotlive"] },
  { slug: "adult-games", name: "Adult Games", focus: "adult games channels and game guides", keywords: ["game", "summertime"] },
  { slug: "amateur", name: "Amateur", focus: "amateur adult creator channels", keywords: ["amateur", "homemade", "sisbela"] },
  { slug: "homemade", name: "Homemade", focus: "homemade adult video channels", keywords: ["homemade", "amateur"] },
  { slug: "ai-girls", name: "AI Girls", focus: "AI girl and virtual creator channels", keywords: ["ai", "sexygirl"] },
  { slug: "models", name: "Adult Models", focus: "adult model and creator channels", keywords: ["carolina", "sisbela", "mika", "latina", "thot", "model"] },
  { slug: "gallery", name: "Adult Gallery", focus: "adult gallery and photo collection channels", keywords: ["gallery", "collection", "photo"] },
  { slug: "sexy-girls", name: "Sexy Girls", focus: "sexy girl creator channels", keywords: ["sexy", "girl", "thot", "latina", "carolina"] },
  { slug: "erotic", name: "Erotic", focus: "erotic adult channels for 18+ users", keywords: ["erotic", "sexy", "hot"] }
];
function adultSubcategoryBySlug(slug) {
  return ADULT_SUBCATEGORIES.find((s) => s.slug === slug);
}
__name(adultSubcategoryBySlug, "adultSubcategoryBySlug");
function matchAdultSubcategory(sub, channels) {
  const matched = [];
  const related = [];
  for (const ch of channels) {
    const hay = `${ch.title} ${ch.username ?? ""} ${ch.description ?? ""} ${ch.tags ?? ""}`.toLowerCase();
    (sub.keywords.some((k) => hay.includes(k)) ? matched : related).push(ch);
  }
  return { matched, related };
}
__name(matchAdultSubcategory, "matchAdultSubcategory");

// src/localized.ts
var LOCALES = [
  {
    code: "es",
    name: "Espa\xF1ol",
    ogLocale: "es_ES",
    dir: "ltr",
    hubTitle: "Canales de Telegram en espa\xF1ol",
    hubIntro: "Encuentra los mejores canales de Telegram por categor\xEDa, ordenados por suscriptores reales y con enlaces oficiales para unirte.",
    ui: {
      home: "Inicio",
      listed: "{count} canales en esta categor\xEDa, ordenados por miembros.",
      top: "Canales destacados",
      safety: "C\xF3mo elegir un canal con seguridad",
      safetyBody: "Comprueba el @usuario exacto antes de unirte: los canales falsos copian nombres y logotipos. Nunca compartas tu c\xF3digo de acceso de Telegram y desconf\xEDa de quien prometa ganancias garantizadas o dinero gratis.",
      faq: "Preguntas frecuentes",
      otherLanguages: "Otros idiomas",
      related: "Categor\xEDas relacionadas",
      channel: "Canal",
      category: "Categor\xEDa",
      members: "miembros",
      open: "Abrir"
    }
  },
  {
    code: "pt",
    name: "Portugu\xEAs",
    ogLocale: "pt_BR",
    dir: "ltr",
    hubTitle: "Canais do Telegram em portugu\xEAs",
    hubIntro: "Encontre os melhores canais do Telegram por categoria, ordenados por inscritos reais e com links oficiais para entrar.",
    ui: {
      home: "In\xEDcio",
      listed: "{count} canais nesta categoria, ordenados por membros.",
      top: "Canais em destaque",
      safety: "Como escolher um canal com seguran\xE7a",
      safetyBody: "Confira o @usu\xE1rio exato antes de entrar: canais falsos copiam nomes e logotipos. Nunca compartilhe seu c\xF3digo de acesso do Telegram e desconfie de promessas de lucro garantido ou dinheiro gr\xE1tis.",
      faq: "Perguntas frequentes",
      otherLanguages: "Outros idiomas",
      related: "Categorias relacionadas",
      channel: "Canal",
      category: "Categoria",
      members: "membros",
      open: "Abrir"
    }
  },
  {
    code: "ru",
    name: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439",
    ogLocale: "ru_RU",
    dir: "ltr",
    hubTitle: "Telegram-\u043A\u0430\u043D\u0430\u043B\u044B \u043D\u0430 \u0440\u0443\u0441\u0441\u043A\u043E\u043C",
    hubIntro: "\u041B\u0443\u0447\u0448\u0438\u0435 Telegram-\u043A\u0430\u043D\u0430\u043B\u044B \u043F\u043E \u043A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u044F\u043C, \u043E\u0442\u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u043F\u043E \u0440\u0435\u0430\u043B\u044C\u043D\u043E\u043C\u0443 \u0447\u0438\u0441\u043B\u0443 \u043F\u043E\u0434\u043F\u0438\u0441\u0447\u0438\u043A\u043E\u0432, \u0441 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u043C\u0438 \u0441\u0441\u044B\u043B\u043A\u0430\u043C\u0438 \u0434\u043B\u044F \u0432\u0441\u0442\u0443\u043F\u043B\u0435\u043D\u0438\u044F.",
    ui: {
      home: "\u0413\u043B\u0430\u0432\u043D\u0430\u044F",
      listed: "\u0412 \u044D\u0442\u043E\u0439 \u043A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u0438 {count} \u043A\u0430\u043D\u0430\u043B\u043E\u0432, \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430 \u043F\u043E \u043F\u043E\u0434\u043F\u0438\u0441\u0447\u0438\u043A\u0430\u043C.",
      top: "\u0422\u043E\u043F \u043A\u0430\u043D\u0430\u043B\u043E\u0432",
      safety: "\u041A\u0430\u043A \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u043A\u0430\u043D\u0430\u043B \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E",
      safetyBody: "\u041F\u0440\u043E\u0432\u0435\u0440\u044F\u0439\u0442\u0435 \u0442\u043E\u0447\u043D\u044B\u0439 @\u044E\u0437\u0435\u0440\u043D\u0435\u0439\u043C \u043F\u0435\u0440\u0435\u0434 \u0432\u0441\u0442\u0443\u043F\u043B\u0435\u043D\u0438\u0435\u043C: \u043F\u043E\u0434\u0434\u0435\u043B\u044C\u043D\u044B\u0435 \u043A\u0430\u043D\u0430\u043B\u044B \u043A\u043E\u043F\u0438\u0440\u0443\u044E\u0442 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044F \u0438 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u044B. \u041D\u0438\u043A\u043E\u0433\u0434\u0430 \u043D\u0435 \u0441\u043E\u043E\u0431\u0449\u0430\u0439\u0442\u0435 \u043A\u043E\u0434 \u0432\u0445\u043E\u0434\u0430 \u0432 Telegram \u0438 \u043D\u0435 \u0432\u0435\u0440\u044C\u0442\u0435 \u043E\u0431\u0435\u0449\u0430\u043D\u0438\u044F\u043C \u0433\u0430\u0440\u0430\u043D\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u043E\u0439 \u043F\u0440\u0438\u0431\u044B\u043B\u0438 \u0438\u043B\u0438 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u044B\u0445 \u0434\u0435\u043D\u0435\u0433.",
      faq: "\u0427\u0430\u0441\u0442\u044B\u0435 \u0432\u043E\u043F\u0440\u043E\u0441\u044B",
      otherLanguages: "\u0414\u0440\u0443\u0433\u0438\u0435 \u044F\u0437\u044B\u043A\u0438",
      related: "\u041F\u043E\u0445\u043E\u0436\u0438\u0435 \u043A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u0438",
      channel: "\u041A\u0430\u043D\u0430\u043B",
      category: "\u041A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u044F",
      members: "\u043F\u043E\u0434\u043F\u0438\u0441\u0447\u0438\u043A\u043E\u0432",
      open: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C"
    }
  },
  {
    code: "ar",
    name: "\u0627\u0644\u0639\u0631\u0628\u064A\u0629",
    ogLocale: "ar_AR",
    dir: "rtl",
    hubTitle: "\u0642\u0646\u0648\u0627\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0628\u0627\u0644\u0639\u0631\u0628\u064A\u0629",
    hubIntro: "\u0627\u0643\u062A\u0634\u0641 \u0623\u0641\u0636\u0644 \u0642\u0646\u0648\u0627\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u062D\u0633\u0628 \u0627\u0644\u0641\u0626\u0629\u060C \u0645\u0631\u062A\u0628\u0629 \u0628\u0639\u062F\u062F \u0627\u0644\u0645\u0634\u062A\u0631\u0643\u064A\u0646 \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u0648\u0645\u0639 \u0631\u0648\u0627\u0628\u0637 \u0627\u0646\u0636\u0645\u0627\u0645 \u0631\u0633\u0645\u064A\u0629.",
    ui: {
      home: "\u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629",
      listed: "{count} \u0642\u0646\u0627\u0629 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0641\u0626\u0629\u060C \u0645\u0631\u062A\u0628\u0629 \u062D\u0633\u0628 \u0627\u0644\u0623\u0639\u0636\u0627\u0621.",
      top: "\u0623\u0628\u0631\u0632 \u0627\u0644\u0642\u0646\u0648\u0627\u062A",
      safety: "\u0643\u064A\u0641 \u062A\u062E\u062A\u0627\u0631 \u0642\u0646\u0627\u0629 \u0628\u0623\u0645\u0627\u0646",
      safetyBody: "\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 @ \u0628\u062F\u0642\u0629 \u0642\u0628\u0644 \u0627\u0644\u0627\u0646\u0636\u0645\u0627\u0645\u060C \u0641\u0627\u0644\u0642\u0646\u0648\u0627\u062A \u0627\u0644\u0645\u0632\u064A\u0641\u0629 \u062A\u0646\u0633\u062E \u0627\u0644\u0623\u0633\u0645\u0627\u0621 \u0648\u0627\u0644\u0634\u0639\u0627\u0631\u0627\u062A. \u0644\u0627 \u062A\u0634\u0627\u0631\u0643 \u0623\u0628\u062F\u064B\u0627 \u0631\u0645\u0632 \u062F\u062E\u0648\u0644 \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0648\u0627\u062D\u0630\u0631 \u0645\u0646 \u0648\u0639\u0648\u062F \u0627\u0644\u0631\u0628\u062D \u0627\u0644\u0645\u0636\u0645\u0648\u0646 \u0623\u0648 \u0627\u0644\u0645\u0627\u0644 \u0627\u0644\u0645\u062C\u0627\u0646\u064A.",
      faq: "\u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0634\u0627\u0626\u0639\u0629",
      otherLanguages: "\u0644\u063A\u0627\u062A \u0623\u062E\u0631\u0649",
      related: "\u0641\u0626\u0627\u062A \u0630\u0627\u062A \u0635\u0644\u0629",
      channel: "\u0627\u0644\u0642\u0646\u0627\u0629",
      category: "\u0627\u0644\u0641\u0626\u0629",
      members: "\u0639\u0636\u0648",
      open: "\u0641\u062A\u062D"
    }
  },
  {
    code: "hi",
    name: "\u0939\u093F\u0928\u094D\u0926\u0940",
    ogLocale: "hi_IN",
    dir: "ltr",
    hubTitle: "\u0939\u093F\u0928\u094D\u0926\u0940 \u092E\u0947\u0902 Telegram \u091A\u0948\u0928\u0932",
    hubIntro: "\u0936\u094D\u0930\u0947\u0923\u0940 \u0915\u0947 \u0905\u0928\u0941\u0938\u093E\u0930 \u0938\u092C\u0938\u0947 \u0905\u091A\u094D\u091B\u0947 Telegram \u091A\u0948\u0928\u0932 \u0916\u094B\u091C\u0947\u0902 \u2014 \u0905\u0938\u0932\u0940 \u0938\u0926\u0938\u094D\u092F \u0938\u0902\u0916\u094D\u092F\u093E \u0915\u0947 \u0915\u094D\u0930\u092E \u092E\u0947\u0902, \u0906\u0927\u093F\u0915\u093E\u0930\u093F\u0915 \u091C\u0949\u0907\u0928 \u0932\u093F\u0902\u0915 \u0915\u0947 \u0938\u093E\u0925\u0964",
    ui: {
      home: "\u0939\u094B\u092E",
      listed: "\u0907\u0938 \u0936\u094D\u0930\u0947\u0923\u0940 \u092E\u0947\u0902 {count} \u091A\u0948\u0928\u0932 \u0939\u0948\u0902, \u0938\u0926\u0938\u094D\u092F\u094B\u0902 \u0915\u0947 \u0915\u094D\u0930\u092E \u092E\u0947\u0902\u0964",
      top: "\u091F\u0949\u092A \u091A\u0948\u0928\u0932",
      safety: "\u091A\u0948\u0928\u0932 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0924\u0930\u0940\u0915\u0947 \u0938\u0947 \u0915\u0948\u0938\u0947 \u091A\u0941\u0928\u0947\u0902",
      safetyBody: "\u091C\u0941\u0921\u093C\u0928\u0947 \u0938\u0947 \u092A\u0939\u0932\u0947 \u0938\u091F\u0940\u0915 @\u092F\u0942\u091C\u093C\u0930\u0928\u0947\u092E \u091C\u093E\u0901\u091A\u0947\u0902 \u2014 \u0928\u0915\u0932\u0940 \u091A\u0948\u0928\u0932 \u0928\u093E\u092E \u0914\u0930 \u0932\u094B\u0917\u094B \u0915\u0949\u092A\u0940 \u0915\u0930\u0924\u0947 \u0939\u0948\u0902\u0964 \u0905\u092A\u0928\u093E Telegram \u0932\u0949\u0917\u093F\u0928 \u0915\u094B\u0921 \u0915\u092D\u0940 \u0938\u093E\u091D\u093E \u0928 \u0915\u0930\u0947\u0902 \u0914\u0930 \u0917\u093E\u0930\u0902\u091F\u0940\u0921 \u092E\u0941\u0928\u093E\u092B\u093C\u0947 \u092F\u093E \u092E\u0941\u092B\u093C\u094D\u0924 \u092A\u0948\u0938\u0947 \u0915\u0947 \u0935\u093E\u0926\u094B\u0902 \u0938\u0947 \u0938\u093E\u0935\u0927\u093E\u0928 \u0930\u0939\u0947\u0902\u0964",
      faq: "\u0905\u0915\u094D\u0938\u0930 \u092A\u0942\u091B\u0947 \u091C\u093E\u0928\u0947 \u0935\u093E\u0932\u0947 \u0938\u0935\u093E\u0932",
      otherLanguages: "\u0905\u0928\u094D\u092F \u092D\u093E\u0937\u093E\u090F\u0901",
      related: "\u0938\u0902\u092C\u0902\u0927\u093F\u0924 \u0936\u094D\u0930\u0947\u0923\u093F\u092F\u093E\u0901",
      channel: "\u091A\u0948\u0928\u0932",
      category: "\u0936\u094D\u0930\u0947\u0923\u0940",
      members: "\u0938\u0926\u0938\u094D\u092F",
      open: "\u0916\u094B\u0932\u0947\u0902"
    }
  },
  {
    code: "id",
    name: "Bahasa Indonesia",
    ogLocale: "id_ID",
    dir: "ltr",
    hubTitle: "Channel Telegram Bahasa Indonesia",
    hubIntro: "Temukan channel Telegram terbaik per kategori, diurutkan berdasarkan jumlah anggota asli dengan tautan bergabung resmi.",
    ui: {
      home: "Beranda",
      listed: "{count} channel dalam kategori ini, diurutkan berdasarkan anggota.",
      top: "Channel teratas",
      safety: "Cara memilih channel dengan aman",
      safetyBody: "Periksa @username yang tepat sebelum bergabung \u2014 channel palsu meniru nama dan logo. Jangan pernah membagikan kode masuk Telegram Anda dan waspadai janji keuntungan pasti atau uang gratis.",
      faq: "Pertanyaan umum",
      otherLanguages: "Bahasa lain",
      related: "Kategori terkait",
      channel: "Channel",
      category: "Kategori",
      members: "anggota",
      open: "Buka"
    }
  }
];
var LOCALIZED_CATEGORY_SLUGS = [
  "adult",
  "crypto-trading",
  "news-updates"
];
function localeByCode(code) {
  return LOCALES.find((l) => l.code === code);
}
__name(localeByCode, "localeByCode");
function isLocalizedCategory(slug) {
  return LOCALIZED_CATEGORY_SLUGS.includes(slug);
}
__name(isLocalizedCategory, "isLocalizedCategory");
function localizedPath(lang, slug) {
  return `/${lang}/category/${slug}`;
}
__name(localizedPath, "localizedPath");
function categoryAlternates(slug, page = 1) {
  const q = page > 1 ? `?page=${page}` : "";
  return [
    { hreflang: "en", path: `/category/${slug}${q}` },
    ...LOCALES.map((l) => ({ hreflang: l.code, path: `${localizedPath(l.code, slug)}${q}` })),
    { hreflang: "x-default", path: `/category/${slug}${q}` }
  ];
}
__name(categoryAlternates, "categoryAlternates");
function hubAlternates() {
  return [
    { hreflang: "en", path: "/" },
    ...LOCALES.map((l) => ({ hreflang: l.code, path: `/${l.code}` })),
    { hreflang: "x-default", path: "/" }
  ];
}
__name(hubAlternates, "hubAlternates");
var LOCALIZED_COPY = {
  es: {
    adult: {
      name: "Adultos 18+",
      title: "Mejores canales de Telegram para adultos 18+ | TGRank",
      description: "Canales de Telegram para adultos (18+) ordenados por suscriptores, con enlaces oficiales. Solo listados y fotos de perfil, nunca publicaciones para adultos.",
      intro: "Solo para adultos (18+). Canales p\xFAblicos de Telegram para adultos ordenados por suscriptores, con enlaces oficiales y fotos de perfil. {site} nunca muestra publicaciones para adultos: el contenido permanece dentro de Telegram. Sal si eres menor de 18 a\xF1os o si el contenido para adultos es ilegal donde vives.",
      faq: [
        ["\xBF{site} aloja contenido para adultos?", "No. Esta p\xE1gina solo muestra listados, fotos de perfil y enlaces oficiales, nunca publicaciones para adultos."],
        ["\xBFC\xF3mo me uno a un canal?", "Abre un listado, comprueba el @usuario exacto y usa el enlace oficial para abrirlo en Telegram y tocar Unirme."]
      ]
    },
    "crypto-trading": {
      name: "Cripto y trading",
      title: "Mejores canales de Telegram de cripto y trading | TGRank",
      description: "Compara los mejores canales de Telegram de criptomonedas por suscriptores: noticias, trading, alertas de ballenas y anuncios oficiales de exchanges.",
      intro: "Los canales p\xFAblicos de criptomonedas m\xE1s suscritos en {site}: noticias de \xFAltima hora, trading, alertas on-chain y anuncios oficiales de exchanges. Comprueba siempre el @usuario exacto. Nada de esto es asesoramiento financiero.",
      faq: [
        ["\xBFCu\xE1l es el mejor canal de noticias cripto?", "Empieza con un canal de titulares y otro de art\xEDculos completos, y compara suscriptores y publicaciones recientes en cada listado."],
        ["\xBFSon seguros los canales de se\xF1ales?", "Trata las promesas de ganancias garantizadas como estafas. Nunca compartas tu c\xF3digo de acceso ni env\xEDes fondos a un administrador."]
      ]
    },
    "news-updates": {
      name: "Noticias",
      title: "Mejores canales de Telegram de noticias | TGRank",
      description: "Canales de Telegram de noticias y actualidad ordenados por suscriptores, con enlaces oficiales para seguir titulares en tiempo real.",
      intro: "Canales de noticias y actualidad que publican titulares y res\xFAmenes diarios en tiempo real, ordenados por suscriptores en {site}. Comprueba el @usuario exacto antes de unirte.",
      faq: [
        ["\xBFSon gratis estos canales de noticias?", "La mayor\xEDa de los canales p\xFAblicos listados son gratis con una cuenta de Telegram. Revisa la descripci\xF3n de cada canal antes de pagar algo."],
        ["\xBFC\xF3mo se ordenan los canales?", "Por n\xFAmero de miembros registrado, de mayor a menor, con datos reales de suscriptores."]
      ]
    }
  },
  pt: {
    adult: {
      name: "Adulto 18+",
      title: "Melhores canais adultos do Telegram 18+ | TGRank",
      description: "Canais adultos do Telegram (18+) ordenados por inscritos, com links oficiais. Apenas listagens e fotos de perfil, nunca posts adultos.",
      intro: "Somente para adultos (18+). Canais p\xFAblicos adultos do Telegram ordenados por inscritos, com links oficiais e fotos de perfil. O {site} nunca mostra posts adultos: o conte\xFAdo fica dentro do Telegram. Saia se voc\xEA tiver menos de 18 anos ou se conte\xFAdo adulto for ilegal onde voc\xEA mora.",
      faq: [
        ["O {site} hospeda conte\xFAdo adulto?", "N\xE3o. Esta p\xE1gina mostra apenas listagens, fotos de perfil e links oficiais, nunca posts adultos."],
        ["Como entro em um canal?", "Abra uma listagem, confira o @usu\xE1rio exato e use o link oficial para abrir no Telegram e tocar em Entrar."]
      ]
    },
    "crypto-trading": {
      name: "Cripto e trading",
      title: "Melhores canais de cripto e trading no Telegram | TGRank",
      description: "Compare os melhores canais de criptomoedas do Telegram por inscritos: not\xEDcias, trading, alertas de baleias e an\xFAncios oficiais de exchanges.",
      intro: "Os canais p\xFAblicos de criptomoedas mais seguidos no {site}: not\xEDcias urgentes, trading, alertas on-chain e an\xFAncios oficiais de exchanges. Confira sempre o @usu\xE1rio exato. Nada aqui \xE9 recomenda\xE7\xE3o de investimento.",
      faq: [
        ["Qual \xE9 o melhor canal de not\xEDcias de cripto?", "Comece com um canal de manchetes e outro de artigos completos, comparando inscritos e posts recentes em cada listagem."],
        ["Canais de sinais s\xE3o seguros?", "Trate promessas de lucro garantido como golpe. Nunca compartilhe seu c\xF3digo de acesso nem envie fundos a um administrador."]
      ]
    },
    "news-updates": {
      name: "Not\xEDcias",
      title: "Melhores canais de not\xEDcias do Telegram | TGRank",
      description: "Canais de not\xEDcias do Telegram ordenados por inscritos, com links oficiais para acompanhar manchetes em tempo real.",
      intro: "Canais de not\xEDcias que publicam manchetes e resumos di\xE1rios em tempo real, ordenados por inscritos no {site}. Confira o @usu\xE1rio exato antes de entrar.",
      faq: [
        ["Esses canais de not\xEDcias s\xE3o gratuitos?", "A maioria dos canais p\xFAblicos listados \xE9 gratuita com uma conta do Telegram. Confira a descri\xE7\xE3o de cada canal antes de pagar qualquer coisa."],
        ["Como os canais s\xE3o ordenados?", "Por n\xFAmero de membros registrado, do maior para o menor, com dados reais de inscritos."]
      ]
    }
  },
  ru: {
    adult: {
      name: "\u0412\u0437\u0440\u043E\u0441\u043B\u044B\u0435 18+",
      title: "\u041B\u0443\u0447\u0448\u0438\u0435 \u0432\u0437\u0440\u043E\u0441\u043B\u044B\u0435 Telegram-\u043A\u0430\u043D\u0430\u043B\u044B 18+ | TGRank",
      description: "\u0412\u0437\u0440\u043E\u0441\u043B\u044B\u0435 Telegram-\u043A\u0430\u043D\u0430\u043B\u044B (18+) \u043F\u043E \u0447\u0438\u0441\u043B\u0443 \u043F\u043E\u0434\u043F\u0438\u0441\u0447\u0438\u043A\u043E\u0432, \u0441 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u043C\u0438 \u0441\u0441\u044B\u043B\u043A\u0430\u043C\u0438. \u0422\u043E\u043B\u044C\u043A\u043E \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u043A\u0430\u043D\u0430\u043B\u043E\u0432 \u0438 \u0444\u043E\u0442\u043E \u043F\u0440\u043E\u0444\u0438\u043B\u044F, \u0431\u0435\u0437 \u0432\u0437\u0440\u043E\u0441\u043B\u044B\u0445 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0439.",
      intro: "\u0422\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u0432\u0437\u0440\u043E\u0441\u043B\u044B\u0445 (18+). \u041F\u0443\u0431\u043B\u0438\u0447\u043D\u044B\u0435 \u0432\u0437\u0440\u043E\u0441\u043B\u044B\u0435 Telegram-\u043A\u0430\u043D\u0430\u043B\u044B \u043F\u043E \u0447\u0438\u0441\u043B\u0443 \u043F\u043E\u0434\u043F\u0438\u0441\u0447\u0438\u043A\u043E\u0432, \u0441 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u043C\u0438 \u0441\u0441\u044B\u043B\u043A\u0430\u043C\u0438 \u0438 \u0444\u043E\u0442\u043E \u043F\u0440\u043E\u0444\u0438\u043B\u044F. {site} \u043D\u0438\u043A\u043E\u0433\u0434\u0430 \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u0432\u0437\u0440\u043E\u0441\u043B\u044B\u0435 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438 \u2014 \u043A\u043E\u043D\u0442\u0435\u043D\u0442 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0432\u043D\u0443\u0442\u0440\u0438 Telegram. \u041F\u043E\u043A\u0438\u043D\u044C\u0442\u0435 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443, \u0435\u0441\u043B\u0438 \u0432\u0430\u043C \u043D\u0435\u0442 18 \u0438\u043B\u0438 \u0442\u0430\u043A\u043E\u0439 \u043A\u043E\u043D\u0442\u0435\u043D\u0442 \u0437\u0430\u043F\u0440\u0435\u0449\u0451\u043D \u0432 \u0432\u0430\u0448\u0435\u0439 \u0441\u0442\u0440\u0430\u043D\u0435.",
      faq: [
        ["\u0420\u0430\u0437\u043C\u0435\u0449\u0430\u0435\u0442 \u043B\u0438 {site} \u0432\u0437\u0440\u043E\u0441\u043B\u044B\u0439 \u043A\u043E\u043D\u0442\u0435\u043D\u0442?", "\u041D\u0435\u0442. \u0417\u0434\u0435\u0441\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u043A\u0430\u043D\u0430\u043B\u043E\u0432, \u0444\u043E\u0442\u043E \u043F\u0440\u043E\u0444\u0438\u043B\u044F \u0438 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u0435 \u0441\u0441\u044B\u043B\u043A\u0438, \u0431\u0435\u0437 \u0432\u0437\u0440\u043E\u0441\u043B\u044B\u0445 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0439."],
        ["\u041A\u0430\u043A \u0432\u0441\u0442\u0443\u043F\u0438\u0442\u044C \u0432 \u043A\u0430\u043D\u0430\u043B?", "\u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u043A\u0430\u043D\u0430\u043B\u0430, \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0442\u043E\u0447\u043D\u044B\u0439 @\u044E\u0437\u0435\u0440\u043D\u0435\u0439\u043C \u0438 \u043F\u0435\u0440\u0435\u0439\u0434\u0438\u0442\u0435 \u043F\u043E \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u043E\u0439 \u0441\u0441\u044B\u043B\u043A\u0435 \u0432 Telegram."]
      ]
    },
    "crypto-trading": {
      name: "\u041A\u0440\u0438\u043F\u0442\u043E \u0438 \u0442\u0440\u0435\u0439\u0434\u0438\u043D\u0433",
      title: "\u041B\u0443\u0447\u0448\u0438\u0435 \u043A\u0440\u0438\u043F\u0442\u043E \u0438 \u0442\u0440\u0435\u0439\u0434\u0438\u043D\u0433 Telegram-\u043A\u0430\u043D\u0430\u043B\u044B | TGRank",
      description: "\u0421\u0440\u0430\u0432\u043D\u0438\u0442\u0435 \u043B\u0443\u0447\u0448\u0438\u0435 \u043A\u0440\u0438\u043F\u0442\u043E\u0432\u0430\u043B\u044E\u0442\u043D\u044B\u0435 Telegram-\u043A\u0430\u043D\u0430\u043B\u044B \u043F\u043E \u043F\u043E\u0434\u043F\u0438\u0441\u0447\u0438\u043A\u0430\u043C: \u043D\u043E\u0432\u043E\u0441\u0442\u0438, \u0442\u0440\u0435\u0439\u0434\u0438\u043D\u0433, \u0430\u043B\u0435\u0440\u0442\u044B \u043A\u0438\u0442\u043E\u0432 \u0438 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u0435 \u043E\u0431\u044A\u044F\u0432\u043B\u0435\u043D\u0438\u044F \u0431\u0438\u0440\u0436.",
      intro: "\u0421\u0430\u043C\u044B\u0435 \u043F\u043E\u043F\u0443\u043B\u044F\u0440\u043D\u044B\u0435 \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u044B\u0435 \u043A\u0440\u0438\u043F\u0442\u043E\u0432\u0430\u043B\u044E\u0442\u043D\u044B\u0435 \u043A\u0430\u043D\u0430\u043B\u044B \u043D\u0430 {site}: \u0441\u0440\u043E\u0447\u043D\u044B\u0435 \u043D\u043E\u0432\u043E\u0441\u0442\u0438, \u0442\u0440\u0435\u0439\u0434\u0438\u043D\u0433, on-chain \u0430\u043B\u0435\u0440\u0442\u044B \u0438 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u0435 \u043E\u0431\u044A\u044F\u0432\u043B\u0435\u043D\u0438\u044F \u0431\u0438\u0440\u0436. \u0412\u0441\u0435\u0433\u0434\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u0439\u0442\u0435 \u0442\u043E\u0447\u043D\u044B\u0439 @\u044E\u0437\u0435\u0440\u043D\u0435\u0439\u043C. \u042D\u0442\u043E \u043D\u0435 \u0444\u0438\u043D\u0430\u043D\u0441\u043E\u0432\u0430\u044F \u0440\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0430\u0446\u0438\u044F.",
      faq: [
        ["\u041A\u0430\u043A\u043E\u0439 \u043A\u0440\u0438\u043F\u0442\u043E-\u043A\u0430\u043D\u0430\u043B \u043B\u0443\u0447\u0448\u0438\u0439 \u0434\u043B\u044F \u043D\u043E\u0432\u043E\u0441\u0442\u0435\u0439?", "\u041D\u0430\u0447\u043D\u0438\u0442\u0435 \u0441 \u043B\u0435\u043D\u0442\u044B \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u043E\u0432 \u0438 \u043E\u0434\u043D\u043E\u0433\u043E \u043A\u0430\u043D\u0430\u043B\u0430 \u0441 \u043F\u043E\u043B\u043D\u044B\u043C\u0438 \u0441\u0442\u0430\u0442\u044C\u044F\u043C\u0438, \u0441\u0440\u0430\u0432\u043D\u0438\u0432 \u043F\u043E\u0434\u043F\u0438\u0441\u0447\u0438\u043A\u043E\u0432 \u0438 \u043D\u0435\u0434\u0430\u0432\u043D\u0438\u0435 \u043F\u043E\u0441\u0442\u044B."],
        ["\u0411\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u044B \u043B\u0438 \u0441\u0438\u0433\u043D\u0430\u043B\u044C\u043D\u044B\u0435 \u043A\u0430\u043D\u0430\u043B\u044B?", "\u041E\u0431\u0435\u0449\u0430\u043D\u0438\u044F \u0433\u0430\u0440\u0430\u043D\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u043E\u0439 \u043F\u0440\u0438\u0431\u044B\u043B\u0438 \u2014 \u043F\u0440\u0438\u0437\u043D\u0430\u043A \u043C\u043E\u0448\u0435\u043D\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u0430. \u041D\u0435 \u0441\u043E\u043E\u0431\u0449\u0430\u0439\u0442\u0435 \u043A\u043E\u0434 \u0432\u0445\u043E\u0434\u0430 \u0438 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0439\u0442\u0435 \u0441\u0440\u0435\u0434\u0441\u0442\u0432\u0430 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430\u043C."]
      ]
    },
    "news-updates": {
      name: "\u041D\u043E\u0432\u043E\u0441\u0442\u0438",
      title: "\u041B\u0443\u0447\u0448\u0438\u0435 \u043D\u043E\u0432\u043E\u0441\u0442\u043D\u044B\u0435 Telegram-\u043A\u0430\u043D\u0430\u043B\u044B | TGRank",
      description: "\u041D\u043E\u0432\u043E\u0441\u0442\u043D\u044B\u0435 Telegram-\u043A\u0430\u043D\u0430\u043B\u044B \u043F\u043E \u0447\u0438\u0441\u043B\u0443 \u043F\u043E\u0434\u043F\u0438\u0441\u0447\u0438\u043A\u043E\u0432, \u0441 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u043C\u0438 \u0441\u0441\u044B\u043B\u043A\u0430\u043C\u0438 \u0434\u043B\u044F \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u043E\u0432 \u0432 \u0440\u0435\u0430\u043B\u044C\u043D\u043E\u043C \u0432\u0440\u0435\u043C\u0435\u043D\u0438.",
      intro: "\u041D\u043E\u0432\u043E\u0441\u0442\u043D\u044B\u0435 \u043A\u0430\u043D\u0430\u043B\u044B \u0441 \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0430\u043C\u0438 \u0438 \u0435\u0436\u0435\u0434\u043D\u0435\u0432\u043D\u044B\u043C\u0438 \u0441\u0432\u043E\u0434\u043A\u0430\u043C\u0438 \u0432 \u0440\u0435\u0430\u043B\u044C\u043D\u043E\u043C \u0432\u0440\u0435\u043C\u0435\u043D\u0438, \u043E\u0442\u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u043F\u043E \u043F\u043E\u0434\u043F\u0438\u0441\u0447\u0438\u043A\u0430\u043C \u043D\u0430 {site}. \u041F\u0440\u043E\u0432\u0435\u0440\u044F\u0439\u0442\u0435 \u0442\u043E\u0447\u043D\u044B\u0439 @\u044E\u0437\u0435\u0440\u043D\u0435\u0439\u043C \u043F\u0435\u0440\u0435\u0434 \u0432\u0441\u0442\u0443\u043F\u043B\u0435\u043D\u0438\u0435\u043C.",
      faq: [
        ["\u042D\u0442\u0438 \u043D\u043E\u0432\u043E\u0441\u0442\u043D\u044B\u0435 \u043A\u0430\u043D\u0430\u043B\u044B \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u044B?", "\u0411\u043E\u043B\u044C\u0448\u0438\u043D\u0441\u0442\u0432\u043E \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u044B\u0445 \u043A\u0430\u043D\u0430\u043B\u043E\u0432 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u044B \u043F\u0440\u0438 \u043D\u0430\u043B\u0438\u0447\u0438\u0438 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430 Telegram. \u041F\u0440\u043E\u0432\u0435\u0440\u044F\u0439\u0442\u0435 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u043A\u0430\u043D\u0430\u043B\u0430 \u043F\u0435\u0440\u0435\u0434 \u043B\u044E\u0431\u043E\u0439 \u043E\u043F\u043B\u0430\u0442\u043E\u0439."],
        ["\u041A\u0430\u043A \u0441\u043E\u0440\u0442\u0438\u0440\u0443\u044E\u0442\u0441\u044F \u043A\u0430\u043D\u0430\u043B\u044B?", "\u041F\u043E \u0437\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u043E\u043C\u0443 \u0447\u0438\u0441\u043B\u0443 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432, \u043E\u0442 \u0431\u043E\u043B\u044C\u0448\u0435\u0433\u043E \u043A \u043C\u0435\u043D\u044C\u0448\u0435\u043C\u0443, \u043F\u043E \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u043C \u0434\u0430\u043D\u043D\u044B\u043C."]
      ]
    }
  },
  ar: {
    adult: {
      name: "\u0644\u0644\u0628\u0627\u0644\u063A\u064A\u0646 18+",
      title: "\u0623\u0641\u0636\u0644 \u0642\u0646\u0648\u0627\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0644\u0644\u0628\u0627\u0644\u063A\u064A\u0646 18+ | TGRank",
      description: "\u0642\u0646\u0648\u0627\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0644\u0644\u0628\u0627\u0644\u063A\u064A\u0646 (18+) \u0645\u0631\u062A\u0628\u0629 \u062D\u0633\u0628 \u0627\u0644\u0645\u0634\u062A\u0631\u0643\u064A\u0646 \u0645\u0639 \u0631\u0648\u0627\u0628\u0637 \u0631\u0633\u0645\u064A\u0629. \u0642\u0648\u0627\u0626\u0645 \u0648\u0635\u0648\u0631 \u0645\u0644\u0641 \u0634\u062E\u0635\u064A \u0641\u0642\u0637\u060C \u062F\u0648\u0646 \u0645\u0646\u0634\u0648\u0631\u0627\u062A \u0644\u0644\u0628\u0627\u0644\u063A\u064A\u0646 \u0623\u0628\u062F\u064B\u0627.",
      intro: "\u0644\u0644\u0628\u0627\u0644\u063A\u064A\u0646 \u0641\u0642\u0637 (18+). \u0642\u0646\u0648\u0627\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0639\u0627\u0645\u0629 \u0644\u0644\u0628\u0627\u0644\u063A\u064A\u0646 \u0645\u0631\u062A\u0628\u0629 \u062D\u0633\u0628 \u0627\u0644\u0645\u0634\u062A\u0631\u0643\u064A\u0646\u060C \u0645\u0639 \u0631\u0648\u0627\u0628\u0637 \u0631\u0633\u0645\u064A\u0629 \u0648\u0635\u0648\u0631 \u0645\u0644\u0641 \u0634\u062E\u0635\u064A. \u0644\u0627 \u064A\u0639\u0631\u0636 {site} \u0623\u0628\u062F\u064B\u0627 \u0645\u0646\u0634\u0648\u0631\u0627\u062A \u0644\u0644\u0628\u0627\u0644\u063A\u064A\u0646\u060C \u0641\u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u064A\u0628\u0642\u0649 \u062F\u0627\u062E\u0644 \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645. \u063A\u0627\u062F\u0631 \u0625\u0630\u0627 \u0643\u0627\u0646 \u0639\u0645\u0631\u0643 \u0623\u0642\u0644 \u0645\u0646 18 \u0623\u0648 \u0643\u0627\u0646 \u0647\u0630\u0627 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u063A\u064A\u0631 \u0642\u0627\u0646\u0648\u0646\u064A \u0641\u064A \u0628\u0644\u062F\u0643.",
      faq: [
        ["\u0647\u0644 \u064A\u0633\u062A\u0636\u064A\u0641 {site} \u0645\u062D\u062A\u0648\u0649 \u0644\u0644\u0628\u0627\u0644\u063A\u064A\u0646\u061F", "\u0644\u0627. \u062A\u0639\u0631\u0636 \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0642\u0648\u0627\u0626\u0645 \u0648\u0635\u0648\u0631 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062E\u0635\u064A \u0648\u0627\u0644\u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u0631\u0633\u0645\u064A\u0629 \u0641\u0642\u0637\u060C \u062F\u0648\u0646 \u0645\u0646\u0634\u0648\u0631\u0627\u062A \u0644\u0644\u0628\u0627\u0644\u063A\u064A\u0646."],
        ["\u0643\u064A\u0641 \u0623\u0646\u0636\u0645 \u0625\u0644\u0649 \u0642\u0646\u0627\u0629\u061F", "\u0627\u0641\u062A\u062D \u0625\u062D\u062F\u0649 \u0627\u0644\u0642\u0648\u0627\u0626\u0645 \u0648\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 @ \u0628\u062F\u0642\u0629 \u062B\u0645 \u0627\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0631\u0627\u0628\u0637 \u0627\u0644\u0631\u0633\u0645\u064A \u0644\u0641\u062A\u062D\u0647\u0627 \u0641\u064A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645."]
      ]
    },
    "crypto-trading": {
      name: "\u0627\u0644\u0639\u0645\u0644\u0627\u062A \u0627\u0644\u0631\u0642\u0645\u064A\u0629 \u0648\u0627\u0644\u062A\u062F\u0627\u0648\u0644",
      title: "\u0623\u0641\u0636\u0644 \u0642\u0646\u0648\u0627\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0644\u0644\u0639\u0645\u0644\u0627\u062A \u0627\u0644\u0631\u0642\u0645\u064A\u0629 \u0648\u0627\u0644\u062A\u062F\u0627\u0648\u0644 | TGRank",
      description: "\u0642\u0627\u0631\u0646 \u0623\u0641\u0636\u0644 \u0642\u0646\u0648\u0627\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0644\u0644\u0639\u0645\u0644\u0627\u062A \u0627\u0644\u0631\u0642\u0645\u064A\u0629 \u062D\u0633\u0628 \u0627\u0644\u0645\u0634\u062A\u0631\u0643\u064A\u0646: \u0627\u0644\u0623\u062E\u0628\u0627\u0631 \u0648\u0627\u0644\u062A\u062F\u0627\u0648\u0644 \u0648\u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0627\u0644\u062D\u064A\u062A\u0627\u0646 \u0648\u0625\u0639\u0644\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0646\u0635\u0627\u062A \u0627\u0644\u0631\u0633\u0645\u064A\u0629.",
      intro: "\u0623\u0643\u062B\u0631 \u0642\u0646\u0648\u0627\u062A \u0627\u0644\u0639\u0645\u0644\u0627\u062A \u0627\u0644\u0631\u0642\u0645\u064A\u0629 \u0627\u0644\u0639\u0627\u0645\u0629 \u0645\u062A\u0627\u0628\u0639\u0629 \u0639\u0644\u0649 {site}: \u0623\u062E\u0628\u0627\u0631 \u0639\u0627\u062C\u0644\u0629 \u0648\u062A\u062F\u0627\u0648\u0644 \u0648\u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0639\u0644\u0649 \u0627\u0644\u0633\u0644\u0633\u0644\u0629 \u0648\u0625\u0639\u0644\u0627\u0646\u0627\u062A \u0645\u0646\u0635\u0627\u062A \u0631\u0633\u0645\u064A\u0629. \u062A\u062D\u0642\u0642 \u062F\u0627\u0626\u0645\u064B\u0627 \u0645\u0646 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 @ \u0628\u062F\u0642\u0629. \u0647\u0630\u0627 \u0644\u064A\u0633 \u0646\u0635\u064A\u062D\u0629 \u0645\u0627\u0644\u064A\u0629.",
      faq: [
        ["\u0645\u0627 \u0623\u0641\u0636\u0644 \u0642\u0646\u0627\u0629 \u0644\u0623\u062E\u0628\u0627\u0631 \u0627\u0644\u0639\u0645\u0644\u0627\u062A \u0627\u0644\u0631\u0642\u0645\u064A\u0629\u061F", "\u0627\u0628\u062F\u0623 \u0628\u0642\u0646\u0627\u0629 \u0639\u0646\u0627\u0648\u064A\u0646 \u0648\u0623\u062E\u0631\u0649 \u0628\u0645\u0642\u0627\u0644\u0627\u062A \u0643\u0627\u0645\u0644\u0629\u060C \u0648\u0642\u0627\u0631\u0646 \u0627\u0644\u0645\u0634\u062A\u0631\u0643\u064A\u0646 \u0648\u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0627\u062A \u0627\u0644\u062D\u062F\u064A\u062B\u0629 \u0641\u064A \u0643\u0644 \u0642\u0627\u0626\u0645\u0629."],
        ["\u0647\u0644 \u0642\u0646\u0648\u0627\u062A \u0627\u0644\u0625\u0634\u0627\u0631\u0627\u062A \u0622\u0645\u0646\u0629\u061F", "\u0627\u0639\u062A\u0628\u0631 \u0648\u0639\u0648\u062F \u0627\u0644\u0631\u0628\u062D \u0627\u0644\u0645\u0636\u0645\u0648\u0646 \u0627\u062D\u062A\u064A\u0627\u0644\u064B\u0627. \u0644\u0627 \u062A\u0634\u0627\u0631\u0643 \u0631\u0645\u0632 \u0627\u0644\u062F\u062E\u0648\u0644 \u0648\u0644\u0627 \u062A\u0631\u0633\u0644 \u0623\u0645\u0648\u0627\u0644\u064B\u0627 \u0625\u0644\u0649 \u0623\u064A \u0645\u0633\u0624\u0648\u0644 \u0642\u0646\u0627\u0629."]
      ]
    },
    "news-updates": {
      name: "\u0627\u0644\u0623\u062E\u0628\u0627\u0631",
      title: "\u0623\u0641\u0636\u0644 \u0642\u0646\u0648\u0627\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0627\u0644\u0625\u062E\u0628\u0627\u0631\u064A\u0629 | TGRank",
      description: "\u0642\u0646\u0648\u0627\u062A \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645 \u0625\u062E\u0628\u0627\u0631\u064A\u0629 \u0645\u0631\u062A\u0628\u0629 \u062D\u0633\u0628 \u0627\u0644\u0645\u0634\u062A\u0631\u0643\u064A\u0646 \u0645\u0639 \u0631\u0648\u0627\u0628\u0637 \u0631\u0633\u0645\u064A\u0629 \u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u0639\u0646\u0627\u0648\u064A\u0646 \u0644\u062D\u0638\u0629 \u0628\u0644\u062D\u0638\u0629.",
      intro: "\u0642\u0646\u0648\u0627\u062A \u0625\u062E\u0628\u0627\u0631\u064A\u0629 \u062A\u0646\u0634\u0631 \u0627\u0644\u0639\u0646\u0627\u0648\u064A\u0646 \u0648\u0627\u0644\u0645\u0644\u062E\u0635\u0627\u062A \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0644\u062D\u0638\u0629 \u0628\u0644\u062D\u0638\u0629\u060C \u0645\u0631\u062A\u0628\u0629 \u062D\u0633\u0628 \u0627\u0644\u0645\u0634\u062A\u0631\u0643\u064A\u0646 \u0639\u0644\u0649 {site}. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 @ \u0628\u062F\u0642\u0629 \u0642\u0628\u0644 \u0627\u0644\u0627\u0646\u0636\u0645\u0627\u0645.",
      faq: [
        ["\u0647\u0644 \u0647\u0630\u0647 \u0627\u0644\u0642\u0646\u0648\u0627\u062A \u0627\u0644\u0625\u062E\u0628\u0627\u0631\u064A\u0629 \u0645\u062C\u0627\u0646\u064A\u0629\u061F", "\u0645\u0639\u0638\u0645 \u0627\u0644\u0642\u0646\u0648\u0627\u062A \u0627\u0644\u0639\u0627\u0645\u0629 \u0627\u0644\u0645\u062F\u0631\u062C\u0629 \u0645\u062C\u0627\u0646\u064A\u0629 \u0628\u062D\u0633\u0627\u0628 \u062A\u064A\u0644\u064A\u062C\u0631\u0627\u0645. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0648\u0635\u0641 \u0643\u0644 \u0642\u0646\u0627\u0629 \u0642\u0628\u0644 \u062F\u0641\u0639 \u0623\u064A \u0645\u0628\u0644\u063A."],
        ["\u0643\u064A\u0641 \u062A\u064F\u0631\u062A\u0628 \u0627\u0644\u0642\u0646\u0648\u0627\u062A\u061F", "\u062D\u0633\u0628 \u0639\u062F\u062F \u0627\u0644\u0623\u0639\u0636\u0627\u0621 \u0627\u0644\u0645\u0633\u062C\u0644 \u0645\u0646 \u0627\u0644\u0623\u0643\u0628\u0631 \u0625\u0644\u0649 \u0627\u0644\u0623\u0635\u063A\u0631\u060C \u0628\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0634\u062A\u0631\u0643\u064A\u0646 \u062D\u0642\u064A\u0642\u064A\u0629."]
      ]
    }
  },
  hi: {
    adult: {
      name: "\u0935\u092F\u0938\u094D\u0915 18+",
      title: "\u0938\u092C\u0938\u0947 \u0905\u091A\u094D\u091B\u0947 \u0935\u092F\u0938\u094D\u0915 Telegram \u091A\u0948\u0928\u0932 18+ | TGRank",
      description: "\u0935\u092F\u0938\u094D\u0915 Telegram \u091A\u0948\u0928\u0932 (18+) \u0938\u0926\u0938\u094D\u092F \u0938\u0902\u0916\u094D\u092F\u093E \u0915\u0947 \u0915\u094D\u0930\u092E \u092E\u0947\u0902, \u0906\u0927\u093F\u0915\u093E\u0930\u093F\u0915 \u0932\u093F\u0902\u0915 \u0915\u0947 \u0938\u093E\u0925\u0964 \u0915\u0947\u0935\u0932 \u0932\u093F\u0938\u094D\u091F\u093F\u0902\u0917 \u0914\u0930 \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u092B\u093C\u094B\u091F\u094B, \u0935\u092F\u0938\u094D\u0915 \u092A\u094B\u0938\u094D\u091F \u0915\u092D\u0940 \u0928\u0939\u0940\u0902\u0964",
      intro: "\u0915\u0947\u0935\u0932 \u0935\u092F\u0938\u094D\u0915\u094B\u0902 \u0915\u0947 \u0932\u093F\u090F (18+)\u0964 \u0938\u093E\u0930\u094D\u0935\u091C\u0928\u093F\u0915 \u0935\u092F\u0938\u094D\u0915 Telegram \u091A\u0948\u0928\u0932 \u0938\u0926\u0938\u094D\u092F \u0938\u0902\u0916\u094D\u092F\u093E \u0915\u0947 \u0915\u094D\u0930\u092E \u092E\u0947\u0902, \u0906\u0927\u093F\u0915\u093E\u0930\u093F\u0915 \u0932\u093F\u0902\u0915 \u0914\u0930 \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u092B\u093C\u094B\u091F\u094B \u0915\u0947 \u0938\u093E\u0925\u0964 {site} \u0935\u092F\u0938\u094D\u0915 \u092A\u094B\u0938\u094D\u091F \u0915\u092D\u0940 \u0928\u0939\u0940\u0902 \u0926\u093F\u0916\u093E\u0924\u093E \u2014 \u0915\u0902\u091F\u0947\u0902\u091F Telegram \u0915\u0947 \u0905\u0902\u0926\u0930 \u0939\u0940 \u0930\u0939\u0924\u093E \u0939\u0948\u0964 \u092F\u0926\u093F \u0906\u092A\u0915\u0940 \u0909\u092E\u094D\u0930 18 \u0938\u0947 \u0915\u092E \u0939\u0948 \u092F\u093E \u0906\u092A\u0915\u0947 \u092F\u0939\u093E\u0901 \u0910\u0938\u093E \u0915\u0902\u091F\u0947\u0902\u091F \u0917\u0948\u0930\u0915\u093E\u0928\u0942\u0928\u0940 \u0939\u0948 \u0924\u094B \u092A\u0947\u091C \u091B\u094B\u0921\u093C \u0926\u0947\u0902\u0964",
      faq: [
        ["\u0915\u094D\u092F\u093E {site} \u0935\u092F\u0938\u094D\u0915 \u0915\u0902\u091F\u0947\u0902\u091F \u0939\u094B\u0938\u094D\u091F \u0915\u0930\u0924\u093E \u0939\u0948?", "\u0928\u0939\u0940\u0902\u0964 \u0907\u0938 \u092A\u0947\u091C \u092A\u0930 \u0915\u0947\u0935\u0932 \u0932\u093F\u0938\u094D\u091F\u093F\u0902\u0917, \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u092B\u093C\u094B\u091F\u094B \u0914\u0930 \u0906\u0927\u093F\u0915\u093E\u0930\u093F\u0915 \u0932\u093F\u0902\u0915 \u0939\u0948\u0902, \u0935\u092F\u0938\u094D\u0915 \u092A\u094B\u0938\u094D\u091F \u0928\u0939\u0940\u0902\u0964"],
        ["\u091A\u0948\u0928\u0932 \u0938\u0947 \u0915\u0948\u0938\u0947 \u091C\u0941\u0921\u093C\u0947\u0902?", "\u0915\u094B\u0908 \u0932\u093F\u0938\u094D\u091F\u093F\u0902\u0917 \u0916\u094B\u0932\u0947\u0902, \u0938\u091F\u0940\u0915 @\u092F\u0942\u091C\u093C\u0930\u0928\u0947\u092E \u091C\u093E\u0901\u091A\u0947\u0902 \u0914\u0930 \u0906\u0927\u093F\u0915\u093E\u0930\u093F\u0915 \u0932\u093F\u0902\u0915 \u0938\u0947 Telegram \u092E\u0947\u0902 \u0916\u094B\u0932\u0915\u0930 Join \u0926\u092C\u093E\u090F\u0901\u0964"]
      ]
    },
    "crypto-trading": {
      name: "\u0915\u094D\u0930\u093F\u092A\u094D\u091F\u094B \u0914\u0930 \u091F\u094D\u0930\u0947\u0921\u093F\u0902\u0917",
      title: "\u0938\u092C\u0938\u0947 \u0905\u091A\u094D\u091B\u0947 \u0915\u094D\u0930\u093F\u092A\u094D\u091F\u094B \u0914\u0930 \u091F\u094D\u0930\u0947\u0921\u093F\u0902\u0917 Telegram \u091A\u0948\u0928\u0932 | TGRank",
      description: "\u0938\u0926\u0938\u094D\u092F \u0938\u0902\u0916\u094D\u092F\u093E \u0915\u0947 \u0906\u0927\u093E\u0930 \u092A\u0930 \u0938\u092C\u0938\u0947 \u0905\u091A\u094D\u091B\u0947 \u0915\u094D\u0930\u093F\u092A\u094D\u091F\u094B Telegram \u091A\u0948\u0928\u0932\u094B\u0902 \u0915\u0940 \u0924\u0941\u0932\u0928\u093E \u0915\u0930\u0947\u0902: \u0928\u094D\u092F\u0942\u091C\u093C, \u091F\u094D\u0930\u0947\u0921\u093F\u0902\u0917, \u0935\u094D\u0939\u0947\u0932 \u0905\u0932\u0930\u094D\u091F \u0914\u0930 \u090F\u0915\u094D\u0938\u091A\u0947\u0902\u091C \u0918\u094B\u0937\u0923\u093E\u090F\u0901\u0964",
      intro: "{site} \u092A\u0930 \u0938\u092C\u0938\u0947 \u091C\u093C\u094D\u092F\u093E\u0926\u093E \u092B\u0949\u0932\u094B \u0915\u093F\u090F \u091C\u093E\u0928\u0947 \u0935\u093E\u0932\u0947 \u0938\u093E\u0930\u094D\u0935\u091C\u0928\u093F\u0915 \u0915\u094D\u0930\u093F\u092A\u094D\u091F\u094B \u091A\u0948\u0928\u0932: \u0924\u093E\u091C\u093C\u093E \u0928\u094D\u092F\u0942\u091C\u093C, \u091F\u094D\u0930\u0947\u0921\u093F\u0902\u0917, \u0911\u0928-\u091A\u0947\u0928 \u0905\u0932\u0930\u094D\u091F \u0914\u0930 \u0906\u0927\u093F\u0915\u093E\u0930\u093F\u0915 \u090F\u0915\u094D\u0938\u091A\u0947\u0902\u091C \u0918\u094B\u0937\u0923\u093E\u090F\u0901\u0964 \u0939\u092E\u0947\u0936\u093E \u0938\u091F\u0940\u0915 @\u092F\u0942\u091C\u093C\u0930\u0928\u0947\u092E \u091C\u093E\u0901\u091A\u0947\u0902\u0964 \u092F\u0939 \u0935\u093F\u0924\u094D\u0924\u0940\u092F \u0938\u0932\u093E\u0939 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964",
      faq: [
        ["\u0915\u094D\u0930\u093F\u092A\u094D\u091F\u094B \u0928\u094D\u092F\u0942\u091C\u093C \u0915\u0947 \u0932\u093F\u090F \u0938\u092C\u0938\u0947 \u0905\u091A\u094D\u091B\u093E \u091A\u0948\u0928\u0932 \u0915\u094C\u0928 \u0938\u093E \u0939\u0948?", "\u090F\u0915 \u0939\u0947\u0921\u0932\u093E\u0907\u0928 \u092B\u0940\u0921 \u0914\u0930 \u090F\u0915 \u092A\u0942\u0930\u0947 \u0932\u0947\u0916 \u0935\u093E\u0932\u0947 \u091A\u0948\u0928\u0932 \u0938\u0947 \u0936\u0941\u0930\u0941\u0906\u0924 \u0915\u0930\u0947\u0902, \u092B\u093F\u0930 \u0939\u0930 \u0932\u093F\u0938\u094D\u091F\u093F\u0902\u0917 \u092E\u0947\u0902 \u0938\u0926\u0938\u094D\u092F \u0914\u0930 \u0939\u093E\u0932 \u0915\u0940 \u092A\u094B\u0938\u094D\u091F \u0924\u0941\u0932\u0928\u093E \u0915\u0930\u0947\u0902\u0964"],
        ["\u0915\u094D\u092F\u093E \u0938\u093F\u0917\u094D\u0928\u0932 \u091A\u0948\u0928\u0932 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0939\u0948\u0902?", "\u0917\u093E\u0930\u0902\u091F\u0940\u0921 \u092E\u0941\u0928\u093E\u092B\u093C\u0947 \u0915\u0947 \u0935\u093E\u0926\u0947 \u0915\u094B \u0927\u094B\u0916\u093E\u0927\u0921\u093C\u0940 \u0938\u092E\u091D\u0947\u0902\u0964 \u0932\u0949\u0917\u093F\u0928 \u0915\u094B\u0921 \u0938\u093E\u091D\u093E \u0928 \u0915\u0930\u0947\u0902 \u0914\u0930 \u090F\u0921\u092E\u093F\u0928 \u0915\u094B \u092A\u0948\u0938\u0947 \u0928 \u092D\u0947\u091C\u0947\u0902\u0964"]
      ]
    },
    "news-updates": {
      name: "\u0938\u092E\u093E\u091A\u093E\u0930",
      title: "\u0938\u092C\u0938\u0947 \u0905\u091A\u094D\u091B\u0947 \u0938\u092E\u093E\u091A\u093E\u0930 Telegram \u091A\u0948\u0928\u0932 | TGRank",
      description: "\u0938\u092E\u093E\u091A\u093E\u0930 Telegram \u091A\u0948\u0928\u0932 \u0938\u0926\u0938\u094D\u092F \u0938\u0902\u0916\u094D\u092F\u093E \u0915\u0947 \u0915\u094D\u0930\u092E \u092E\u0947\u0902, \u0906\u0927\u093F\u0915\u093E\u0930\u093F\u0915 \u0932\u093F\u0902\u0915 \u0915\u0947 \u0938\u093E\u0925 \u2014 \u0939\u0947\u0921\u0932\u093E\u0907\u0928 \u0930\u093F\u092F\u0932 \u091F\u093E\u0907\u092E \u092E\u0947\u0902 \u092B\u0949\u0932\u094B \u0915\u0930\u0947\u0902\u0964",
      intro: "\u0930\u093F\u092F\u0932 \u091F\u093E\u0907\u092E \u092E\u0947\u0902 \u0939\u0947\u0921\u0932\u093E\u0907\u0928 \u0914\u0930 \u0930\u094B\u091C\u093C \u0915\u093E \u0938\u093E\u0930\u093E\u0902\u0936 \u092A\u094B\u0938\u094D\u091F \u0915\u0930\u0928\u0947 \u0935\u093E\u0932\u0947 \u0938\u092E\u093E\u091A\u093E\u0930 \u091A\u0948\u0928\u0932, {site} \u092A\u0930 \u0938\u0926\u0938\u094D\u092F \u0938\u0902\u0916\u094D\u092F\u093E \u0915\u0947 \u0915\u094D\u0930\u092E \u092E\u0947\u0902\u0964 \u091C\u0941\u0921\u093C\u0928\u0947 \u0938\u0947 \u092A\u0939\u0932\u0947 \u0938\u091F\u0940\u0915 @\u092F\u0942\u091C\u093C\u0930\u0928\u0947\u092E \u091C\u093E\u0901\u091A\u0947\u0902\u0964",
      faq: [
        ["\u0915\u094D\u092F\u093E \u092F\u0947 \u0938\u092E\u093E\u091A\u093E\u0930 \u091A\u0948\u0928\u0932 \u092E\u0941\u092B\u093C\u094D\u0924 \u0939\u0948\u0902?", "\u0905\u0927\u093F\u0915\u093E\u0902\u0936 \u0938\u093E\u0930\u094D\u0935\u091C\u0928\u093F\u0915 \u091A\u0948\u0928\u0932 Telegram \u0905\u0915\u093E\u0909\u0902\u091F \u0938\u0947 \u092E\u0941\u092B\u093C\u094D\u0924 \u0939\u0948\u0902\u0964 \u0915\u0941\u091B \u092D\u0940 \u092D\u0941\u0917\u0924\u093E\u0928 \u0915\u0930\u0928\u0947 \u0938\u0947 \u092A\u0939\u0932\u0947 \u091A\u0948\u0928\u0932 \u0915\u093E \u0935\u093F\u0935\u0930\u0923 \u091C\u093E\u0901\u091A\u0947\u0902\u0964"],
        ["\u091A\u0948\u0928\u0932\u094B\u0902 \u0915\u093E \u0915\u094D\u0930\u092E \u0915\u0948\u0938\u0947 \u0924\u092F \u0939\u094B\u0924\u093E \u0939\u0948?", "\u0926\u0930\u094D\u091C \u0938\u0926\u0938\u094D\u092F \u0938\u0902\u0916\u094D\u092F\u093E \u0915\u0947 \u0906\u0927\u093E\u0930 \u092A\u0930, \u0938\u092C\u0938\u0947 \u092C\u0921\u093C\u0947 \u0938\u0947 \u091B\u094B\u091F\u0947 \u0915\u0940 \u0913\u0930, \u0905\u0938\u0932\u0940 \u0921\u0947\u091F\u093E \u0938\u0947\u0964"]
      ]
    }
  },
  id: {
    adult: {
      name: "Dewasa 18+",
      title: "Channel Telegram dewasa terbaik 18+ | TGRank",
      description: "Channel Telegram dewasa (18+) diurutkan berdasarkan anggota dengan tautan resmi. Hanya daftar dan foto profil, tidak pernah postingan dewasa.",
      intro: "Khusus dewasa (18+). Channel Telegram dewasa publik diurutkan berdasarkan anggota, dengan tautan resmi dan foto profil. {site} tidak pernah menampilkan postingan dewasa \u2014 konten tetap di dalam Telegram. Tinggalkan halaman ini jika Anda di bawah 18 tahun atau konten dewasa ilegal di tempat Anda.",
      faq: [
        ["Apakah {site} menampung konten dewasa?", "Tidak. Halaman ini hanya menampilkan daftar, foto profil, dan tautan resmi, tidak pernah postingan dewasa."],
        ["Bagaimana cara bergabung ke channel?", "Buka salah satu daftar, periksa @username yang tepat, lalu gunakan tautan resmi untuk membukanya di Telegram."]
      ]
    },
    "crypto-trading": {
      name: "Kripto & trading",
      title: "Channel Telegram kripto & trading terbaik | TGRank",
      description: "Bandingkan channel Telegram kripto terbaik berdasarkan anggota: berita, trading, peringatan whale, dan pengumuman resmi exchange.",
      intro: "Channel kripto publik dengan pengikut terbanyak di {site}: berita terkini, trading, peringatan on-chain, dan pengumuman resmi exchange. Selalu periksa @username yang tepat. Ini bukan nasihat keuangan.",
      faq: [
        ["Channel berita kripto mana yang terbaik?", "Mulai dengan feed judul berita dan satu sumber artikel lengkap, lalu bandingkan anggota dan postingan terbaru di setiap daftar."],
        ["Apakah channel sinyal aman?", "Anggap janji keuntungan pasti sebagai penipuan. Jangan bagikan kode masuk dan jangan kirim dana ke admin channel."]
      ]
    },
    "news-updates": {
      name: "Berita",
      title: "Channel Telegram berita terbaik | TGRank",
      description: "Channel Telegram berita diurutkan berdasarkan anggota dengan tautan resmi untuk mengikuti judul berita secara real time.",
      intro: "Channel berita yang memposting judul dan ringkasan harian secara real time, diurutkan berdasarkan anggota di {site}. Periksa @username yang tepat sebelum bergabung.",
      faq: [
        ["Apakah channel berita ini gratis?", "Sebagian besar channel publik yang terdaftar gratis dengan akun Telegram. Periksa deskripsi channel sebelum membayar apa pun."],
        ["Bagaimana urutan channel ditentukan?", "Berdasarkan jumlah anggota tercatat, dari terbesar ke terkecil, dengan data asli."]
      ]
    }
  }
};

// src/app.ts
function languageLinks(slug, current, heading) {
  const links = [
    `<a href="/category/${slug}" hreflang="en" lang="en"${current === "en" ? ' aria-current="page"' : ""}>English</a>`,
    ...LOCALES.map((l) => `<a href="${localizedPath(l.code, slug)}" hreflang="${l.code}" lang="${l.code}"${current === l.code ? ' aria-current="page"' : ""}>${esc(l.name)}</a>`)
  ];
  return `<section class="block prose"><h2>${esc(heading)}</h2><p>${links.join(" \xB7 ")}</p></section>`;
}
__name(languageLinks, "languageLinks");
var PAGE_SIZE = 24;
var SITEMAP_PAGE_SIZE = 5e4;
var SITEMAP_MIN_CHANNELS = 5;
var COUNTRIES = {
  us: { name: "United States", lang: "en", intro: "Telegram channels for a United States audience \u2014 news, sports, AI, crypto and deals." },
  gb: { name: "United Kingdom", lang: "en", intro: "Telegram channels for a United Kingdom audience \u2014 UK news, Premier League, deals and more." },
  it: { name: "Italy", lang: "it", intro: "Canali Telegram italiani \u2014 notizie, sport, tecnologia e offerte, con link ufficiali." },
  de: { name: "Germany", lang: "de", intro: "Deutsche Telegram-Kan\xE4le \u2014 Nachrichten, Sport, Technik und Angebote, mit offiziellen Links." }
};
var GUIDE_PATHS = [
  "/guides/best-crypto-news-telegram-channels",
  "/guides/verify-official-telegram-channel-vs-copycat",
  "/guides/how-to-list-telegram-channel-free"
];
function parseTags(channel) {
  try {
    return [...new Set(JSON.parse(channel.tags).map(normalizeTagSlug))];
  } catch {
    return [];
  }
}
__name(parseTags, "parseTags");
function joinUrl(channel) {
  if (channel.username)
    return `https://t.me/${channel.username}`;
  return channel.invite_link ?? "https://telegram.org";
}
__name(joinUrl, "joinUrl");
function apexDomain(env) {
  const raw2 = (env.SITE_DOMAIN ?? "").trim().toLowerCase();
  if (!raw2)
    return null;
  const host = raw2.replace(/^https?:\/\//, "").split("/")[0].split(":")[0].replace(/\.$/, "").replace(/^www\./, "");
  if (!host.includes(".") || host === "localhost" || host.endsWith(".localhost"))
    return null;
  return host;
}
__name(apexDomain, "apexDomain");
function createApp(deps = {}) {
  const app2 = new Hono3();
  const fetchFn = deps.fetchFn ?? fetch;
  const now = deps.now ?? (() => /* @__PURE__ */ new Date());
  const clientFor = /* @__PURE__ */ __name((env) => deps.telegramClient ?? createTelegramClient(env.BOT_TOKEN ?? "", fetchFn), "clientFor");
  const healMemberCounts = /* @__PURE__ */ __name(async (env, channels) => {
    const zero = channels.filter((ch) => !(ch.member_count > 0) && ch.username);
    if (zero.length === 0)
      return channels;
    const client = clientFor(env);
    const healed = /* @__PURE__ */ new Map();
    await Promise.all(zero.map(async (ch) => {
      try {
        const n = await fetchMemberCount(client, { id: ch.chat_id, type: "channel", username: ch.username ?? void 0 }, fetchFn);
        if (n > 0) {
          await recordMemberCount(env.DB, ch, n, now().toISOString());
          healed.set(ch.id, n);
        }
      } catch {
      }
    }));
    return channels.map((ch) => healed.has(ch.id) ? { ...ch, member_count: healed.get(ch.id) } : ch);
  }, "healMemberCounts");
  app2.use("*", async (c, next) => {
    const original = c.env;
    c.env = { ...resolveEnv(original), D1_ORIGINAL: original.DB };
    if (!c.req.path.startsWith("/media/") && !c.req.path.startsWith("/api/admin/")) {
      await ensureSeededFromLocal(c.env);
    }
    await next();
  });
  app2.use("*", async (c, next) => {
    await next();
    c.header("x-content-type-options", "nosniff");
    c.header("referrer-policy", "strict-origin-when-cross-origin");
    c.header("x-frame-options", "SAMEORIGIN");
    c.header("permissions-policy", "camera=(), microphone=(), geolocation=()");
  });
  app2.use("*", async (c, next) => {
    const apex = apexDomain(c.env);
    if (apex) {
      const url = new URL(c.req.url);
      if (url.hostname.toLowerCase().startsWith("www.") || url.hostname.toLowerCase().endsWith("tgindex.website") && !url.pathname.startsWith("/api/")) {
        return c.redirect(`https://${apex}${url.pathname}${url.search}`, 301);
      }
    }
    await next();
  });
  app2.use("*", async (c, next) => {
    if (c.req.method !== "GET" || c.req.path.startsWith("/api/") || c.req.path.startsWith("/auth/") || ["/login", "/signup", "/dashboard"].includes(c.req.path) || (c.req.header("cookie") ?? "").includes("tg_session="))
      return next();
    const cache = globalThis.caches?.default;
    const reqUrl = new URL(c.req.url);
    const keep = new URLSearchParams();
    for (const k of ["page", "q"]) {
      const v = reqUrl.searchParams.get(k);
      if (v)
        keep.set(k, v);
    }
    keep.set("__cv", "2");
    const cacheKey = new Request(`${reqUrl.origin}${reqUrl.pathname}?${keep}`);
    const usable = /* @__PURE__ */ __name(async (r) => {
      if (!r || r.status !== 200)
        return null;
      try {
        const text = await r.clone().text();
        if (text.includes("Back shortly"))
          return null;
      } catch {
        return null;
      }
      return r;
    }, "usable");
    let stale = null;
    if (cache) {
      try {
        const hit = await usable(await cache.match(cacheKey));
        if (hit)
          return hit;
        try {
          await cache.delete(cacheKey);
        } catch {
        }
      } catch {
      }
    }
    try {
      await next();
    } catch (err) {
      if (cache) {
        try {
          stale = await usable(await cache.match(cacheKey, { ignoreMethod: true }));
        } catch {
        }
      }
      if (stale)
        return stale;
      throw err;
    }
    if (c.res.status >= 500 && cache) {
      try {
        stale = await usable(await cache.match(cacheKey, { ignoreMethod: true }));
      } catch {
      }
      if (stale)
        return stale;
    }
    const cc = c.res.headers.get("cache-control") ?? "";
    if (c.res.status === 200 && !cc)
      c.header("cache-control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400, stale-if-error=86400");
    if (cache && c.res.status === 200 && !cc.includes("no-store") && !cc.includes("private")) {
      try {
        const clone = new Response(c.res.clone().body, c.res);
        clone.headers.set("cache-control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400, stale-if-error=86400");
        c.executionCtx.waitUntil(cache.put(cacheKey, clone));
      } catch {
      }
    }
  });
  app2.onError((err, c) => {
    console.error("WORKER_ERR:", err?.message, "HAS_DB:", Boolean(c.env?.DB), "PATH:", c.req.path);
    return c.html("<h1>TGRank</h1><p>Telegram Channels Directory. Back shortly.</p>", 503, {
      "retry-after": "300",
      "cache-control": "no-store, no-cache, must-revalidate"
    });
  });
  app2.get("/healthz", (c) => c.json({ ok: true, service: c.env.SITE_NAME ?? "TGRank" }));
  const brandCache = { "cache-control": "public, max-age=86400, s-maxage=604800" };
  const svgResponse = /* @__PURE__ */ __name((svg) => new Response(svg, { headers: { "content-type": "image/svg+xml; charset=utf-8", ...brandCache } }), "svgResponse");
  app2.get("/logo.svg", () => svgResponse(LOGO_SVG));
  app2.get("/favicon.svg", () => svgResponse(FAVICON_SVG));
  app2.get("/favicon.ico", () => svgResponse(FAVICON_SVG));
  app2.get("/apple-touch-icon.png", () => svgResponse(LOGO_SVG));
  app2.get("/apple-touch-icon-precomposed.png", () => svgResponse(LOGO_SVG));
  app2.get("/og.png", (c) => new Response(Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAABLAAAAJ2CAIAAADAIuwLAABUzklEQVR4nO3dZ5wT5fr/8Zn0zZZkC3XpvfdeLCiIoAgoIkUExQJ2PVZEVOxiQ7FTFGmCCCq9iCAd6b33sr1ka9r/Ab8/h8MmIbszKbv35/06D46Z5LqvbMIk38zMfcuRMbESAAAAAEA8mlA3AAAAAAAIDQIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAACIpACAAAAACCIhACAAAAgKAIhAAAAAAgKAIhAAAAAAiKQAgAAAAAgiIQAgAAAICgCIQAAAAAICgCIQAAAAAIikAIAAAAAIIiEAIAAACAoAiEAAAAACAoAiEAAAAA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s5fXmt53qmrZv2+fx/lC7+rbv6en80XnzJoV6JYAlBYEQhVs2rDe21R+L70yJiIiws86sizf2r3H7Llej8+EVUunTp30dj1PYmLi+HffL/qJXrFipY8++czPodVlMHj+EuDta2JERMRTzzwXyI7C2oQPP/AxBcL4d94r1sWEVapW/fjTz2vW9HcZLnXx0vsvDHdlxXLx4gVvO6WoqFDOK9OocePvJ0978eVXfBxbm/nz9L179gSzK98C/WbYuGG9t+lzGjVu/Njox/1vtSiblznPJElq1NjzKQNX27hhg8vleSaw+wYP9TZxbkJCwsBBgzxucrlcwTkWN23K5KI3xsTEFD2R1W63z583NwgtASgVCIQqyMzMXPznHx431a1X77vJU70do7iiWvXqj44avWzl6q+/+0GVA2jBaWn6tKneHt6v/92z586/5dbusbFxer2+StWqD4x48I/FS0M1Bby3a0JuubV79eo1rrnRaDR+OvFLb+syi2DXzh1zZnv98Vir1X708aevv/mW5XqrtDdr1nz8u+8vX7WmT99+siZIaxheg5fef2G4K6tQseKvC34f8dBIf875tFit3r7uB/oKrmtERUUlVqnStl370U88+fOsOQv/XHJTN69nikqStH/fvvfffTto7fkj0G8Gm802f57X+S2fff6F0U886SM/JyQkvPHW297eY+lpad4mah795FO39+odHx+v1Wq9FU9PT1u2dInHTdHR0RMnfWUqMpm2yWSaOOlrs9nzakyL//wjOMtprFyx/OyZM/7cc8XyZWle5vUBICART4sKhImffdrrjjs8nmbWoWOnZavWzPtlzt9rVh8+dCgjI0Ov11ss1rj4uAYNGjZu2rRNm3aNGqs/z0oQWlr05x+PPDa6br16Hre2at36m+89/FoZEocPH/LYp8lkmvPrb5Mmfr727zUXLpy3WCydu3Qd/cSTNWsJGgmueOetN1q1bl2vXn2PWzUazf3Dhvfp03fp0sWrV648dvRoSkqK3V5osVissbH16zdo3qJl5y5dvb03gomXvljCbVcmS3Kz5i2aNW/x6muvnzl9euvWLfv37T118uSpU6eyMjNyc3MLCgqMJlPlypXbte8w8uFHPU7p4XK5SrCSYXGNGTtuzNhxJXjgqVMnR44YVlBQoHpLCgX6zfDlxM/v6tffYPCwtqosy88+/8Kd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QgAAAAAQFIEQAAAAAARFIAQAAAAAQREIAQAAAEBQBEIAAAAAEBSBEAAAAAAERSAEAAAAAEERCAEAAABAUARCAAAAABAUgRAAAAAABEUgBAAAAABBEQgBAAAAQFAEQgAAAAAQFIEQAAAAAARFIAQAAAAAQREIAQAAAEBQBEIAAAAAEBSBEAAAAAAERSAEAAAAAEERCAEAAABAUARCAAAAABAUgRAAAAAABEUgBAAAAABBEQgBAAAAQFAEQgAAAAAQFIEQAAAAAARFIAQAAAAAQREIAQAAAEBQBEIAAAAAEBSBEAAAAAAERSAEAAAAAEERCAEAAABAUARCAAAAABAUgRAAAAAABEUgBAAAAABBEQgBAAAAQFAEQgAAAAAQFIEQAAAAAARFIAQAAAAAQREIAQAAAEBQBEIAAAAAEBSBEAAAAAAERSAEAAAAAEERCAEAAABAUARCAAAAABAUgRAAAAAABEUgBAAAAABBEQgBAAAAQFAEQgAAAAAQFIEQAAAAAARFIAQAAAAAQREIAQAAAEBQBEIAAAAAEBSBEAAAAAAERSAEAAAAAEERCAEAAABAUARCAAAAABAUgRAAAAAABEUgBAAAAABBEQgBAAAAQFAEQgAAAAAQFIEQAAAAAARFIAQAAAAAQREIAQAAAEBQBEIAAAAAEBSBEAAAAAAERSAEAAAAAEERCAEAAABAUARCAAAAABAUgRAAAAAABEUgBAAAAABBEQgBAAAAQFAEQgAAAAAQFIEQAAAAAARFIAQAAAAAQREIAQAAAEBQBEIAAAAAEBSBEAAAAAAERSAEAAAAAEERCAEAAABAUARCAAAAABAUgRAAAAAABEUgBAAAAABBEQgBAAAAQFAEQgAAAAAQFIEQAAAAAARFIAQAAAAAQREIAQAAAEBQBEIAAAAAEBSBEAAAAAAERSAEAAAAAEERCAEAAABAUARCAAAAABAUgRAAAAAABEUgBAAAAABBEQgBAAAAQFAEQgAAAAAQFIEQAAAAAARFIAQAAAAAQREIAQAAAEBQBEIAAAAAEBSBEAAAAAAERSAEAAAAAEERCAEAAABAUARCAAAAABAUgRAAAAAABEUgBAAAAABBEQgBAAAAQFAEQgAAAAAQFIEQAAAAAARFIAQAAAAAQREIAQAAAEBQBEIAAAAAEBSBEAAAAAAERSAEAAAAAEERCAEAAABAUARCAAAAABAUgRAAAAAABEUgBAAAAABBEQgBAAAAQFAEQgAAAAAQFIEQAAAAAARFIAQAAAAAQREIAQAAAEBQBEIAAAAAEBSBEAAAAAAERSAEAAAAAEERCAEAAABAUARCAAAAABAUgRAAAAAABEUgBAAAAABBEQgBAAAAQFAEQgAAAAAQFIEQAAAAAARFIAQAAAAAQf0/qazdqnAx+8wAAAAASUVORK5CYII="), (ch) => ch.charCodeAt(0)), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } }));
  app2.get("/og.svg", (c) => svgResponse(ogSvg(c.env.SITE_NAME ?? "TGRank")));
  app2.get(
    "/manifest.webmanifest",
    (c) => new Response(manifestJson(c.env), {
      headers: { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "public, max-age=86400" }
    })
  );
  const secureReq = /* @__PURE__ */ __name((c) => new URL(c.req.url).protocol === "https:", "secureReq");
  const currentUser = /* @__PURE__ */ __name(async (c) => userFromSession(c.env.DB, cookieValue(c.req.header("cookie"), SESSION_COOKIE), now()), "currentUser");
  const safeNext = /* @__PURE__ */ __name((v) => v && v.startsWith("/") && !v.startsWith("//") ? v : "/dashboard", "safeNext");
  const loginPage = /* @__PURE__ */ __name((c, opts = {}) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const emailReady = Boolean(env.RESEND_API_KEY);
    const botUser = (env.BOT_USERNAME ?? "Alisaxsbot").replace(/^@/, "");
    const next = safeNext(opts.next);
    c.header(
      "set-cookie",
      `tg_login_next=${encodeURIComponent(next)}; Path=/auth; HttpOnly; SameSite=Lax; Max-Age=600${secureReq(c) ? "; Secure" : ""}`
    );
    const googleIcon = `<svg viewBox="0 0 48 48" width="28" height="28" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"/></svg>`;
    const tgIcon = `<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#229ED9"/><path fill="#fff" d="M17.9 6.4 5.6 11.1c-.8.3-.8 1.4.1 1.7l3 1 1.2 3.7c.2.6 1 .8 1.5.3l1.7-1.6 3.1 2.3c.6.4 1.4.1 1.6-.6l2-10.3c.2-.8-.7-1.5-1.9-1.2zM9.7 13.2l7-4.4c.2-.1.4.2.2.3l-5.9 5.4-.3 2.4-1-3.7z"/></svg>`;
    const body = `
<style>
.auth-card{max-width:440px;margin:24px auto;padding:28px 24px;border:1px solid var(--border,#26313d);border-radius:20px;background:var(--card,#12161c)}
.auth-card h1{margin:0 0 8px;font-size:1.6rem}
.auth-sub{color:var(--muted,#8b98a5);margin:0 0 22px;line-height:1.5}
.auth-error{background:rgba(220,53,69,.12);border:1px solid rgba(220,53,69,.45);color:#ff8a94;padding:12px 14px;border-radius:12px;margin:0 0 16px}
.auth-ok{background:rgba(35,165,90,.12);border:1px solid rgba(35,165,90,.45);padding:12px 14px;border-radius:12px;margin:0 0 16px}
.auth-google{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;box-sizing:border-box;padding:14px;border-radius:12px;background:#fff;color:#1f1f1f!important;font-weight:600;font-size:1rem;text-decoration:none;border:1px solid #dadce0}
.auth-google:hover{background:#f8f9fa}
.auth-tg{display:flex;align-items:center;justify-content:center;min-height:52px;margin-top:12px;border:1px solid var(--border,#26313d);border-radius:12px;padding:6px}
.auth-divider{display:flex;align-items:center;gap:14px;color:var(--muted,#8b98a5);margin:22px 0}
.auth-divider::before,.auth-divider::after{content:"";flex:1;height:1px;background:var(--border,#26313d)}
.auth-email label{display:block;font-weight:600;font-size:.92rem}
.auth-email input{width:100%;padding:13px 14px;border-radius:12px;margin:8px 0 12px;box-sizing:border-box;border:1px solid var(--border,#26313d);background:transparent;color:inherit;font-size:1rem}
.auth-email button{width:100%;padding:14px;border-radius:12px;font-size:1rem;font-weight:600}
.auth-terms{color:var(--muted,#8b98a5);font-size:.85rem;text-align:center;margin:18px 0 0;line-height:1.5}
</style>
<nav class="crumbs"><a href="/">Home</a> / Log in</nav>
<section class="auth-card">
<h1>Log in or sign up</h1>
<p class="auth-sub">Save channels and build your watchlist on ${esc(siteName)}. No password needed \u2014 stay signed in for a year.</p>
${opts.error ? `<p class="auth-error" role="alert">${esc(opts.error)}</p>` : ""}
${opts.sent ? `<p class="auth-ok" role="status">Check your inbox \u2014 we sent you a sign-in link. It expires in 30 minutes.</p>` : ""}
<a class="auth-google" href="/auth/google?next=${encodeURIComponent(next)}">${googleIcon}<span>Continue with Google</span></a>
<div class="auth-tg"><script async src="https://telegram.org/js/telegram-widget.js?22" data-telegram-login="${esc(botUser)}" data-size="large" data-radius="10" data-auth-url="${esc(siteOrigin(env))}/auth/telegram" data-request-access="write"><\/script><noscript><a href="https://t.me/${esc(botUser)}" aria-label="Continue with Telegram">${tgIcon}</a></noscript></div>
<div class="auth-divider"><span>or</span></div>
<div class="auth-email" id="email">
${emailReady ? `<form method="post" action="/auth/email">
<input type="hidden" name="next" value="${esc(next)}">
<label>Continue with email<input type="email" name="email" required autocomplete="email" placeholder="you@example.com"></label>
<button class="btn" type="submit">Email me a sign-in link</button>
</form>` : `<p>Email sign-in is being set up.</p>`}
</div>
<p class="auth-terms">By continuing you agree to the <a href="/terms">Terms</a> and <a href="/privacy-policy">Privacy Policy</a>.</p>
</section>`;
    return c.html(layout(env, {
      title: `Log in or sign up | ${siteName}`,
      description: `Log in to ${siteName} with Google, Telegram or email to save Telegram channels to your dashboard.`,
      path: "/login",
      noindex: true,
      narrow: true
    }, body));
  }, "loginPage");
  app2.get("/login", async (c) => {
    if (await currentUser(c))
      return c.redirect("/dashboard", 302);
    return loginPage(c, { next: c.req.query("next") });
  });
  app2.get("/signup", async (c) => {
    if (await currentUser(c))
      return c.redirect("/dashboard", 302);
    return loginPage(c, { next: c.req.query("next") });
  });
  app2.post("/auth/email", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const form = await c.req.parseBody().catch(() => ({}));
    const email = String(form.email ?? "").trim().toLowerCase();
    const next = safeNext(typeof form.next === "string" ? form.next : void 0);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return loginPage(c, { error: "Enter a valid email address.", next });
    }
    if (!env.RESEND_API_KEY) {
      return loginPage(c, { error: "Email sign-in is not configured yet. Please try Google.", next });
    }
    const token = await createMagicToken(env.DB, email, now());
    const link = `${siteOrigin(env)}/auth/email/verify?token=${encodeURIComponent(token)}&next=${encodeURIComponent(next)}`;
    const res = await fetchFn("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: env.EMAIL_FROM ?? `${siteName} <login@tgrank.xyz>`,
        to: [email],
        subject: `Your ${siteName} sign-in link`,
        text: `Sign in to ${siteName}:
${link}

This link expires in 30 minutes and can be used once. If you did not request it, ignore this email.`
      })
    });
    if (!res.ok)
      return loginPage(c, { error: "Could not send the email. Please try again.", next });
    return loginPage(c, { sent: true, next });
  });
  app2.get("/auth/email/verify", async (c) => {
    const token = c.req.query("token") ?? "";
    const email = token ? await consumeMagicToken(c.env.DB, token, now()) : null;
    if (!email)
      return loginPage(c, { error: "That sign-in link expired or was already used. Request a new one." });
    const user = await upsertUser(c.env.DB, { email }, now().toISOString());
    const session = await createSession(c.env.DB, user.id, now());
    c.header("set-cookie", sessionCookie(session, secureReq(c)));
    return c.redirect(safeNext(c.req.query("next")), 302);
  });
  const googleRedirectUri = /* @__PURE__ */ __name((c) => {
    const u = new URL(c.req.url);
    const host = u.hostname.replace(/^www\./, "");
    return `${u.protocol}//${host}${u.port ? `:${u.port}` : ""}/auth/google/callback`;
  }, "googleRedirectUri");
  const googleCreds = /* @__PURE__ */ __name((env) => ({
    id: (env.GOOGLE_CLIENT_ID ?? "").trim(),
    secret: (env.GOOGLE_CLIENT_SECRET ?? "").trim()
  }), "googleCreds");
  app2.get("/auth/google", async (c) => {
    const env = c.env;
    const { id, secret } = googleCreds(env);
    if (!id || !secret) {
      return loginPage(c, { error: "Google sign-in is not configured yet. Use email below." });
    }
    const nonce = randomToken(16);
    const params = new URLSearchParams({
      client_id: id,
      redirect_uri: googleRedirectUri(c),
      response_type: "code",
      scope: "openid email profile",
      state: await signOAuthState(secret, nonce, safeNext(c.req.query("next")), now()),
      prompt: "select_account",
      access_type: "online"
    });
    c.header(
      "set-cookie",
      `${OAUTH_STATE_COOKIE}=${nonce}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secureReq(c) ? "; Secure" : ""}`
    );
    return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`, 302);
  });
  app2.get("/auth/google/callback", async (c) => {
    try {
      const env = c.env;
      const { id, secret } = googleCreds(env);
      const fail = /* @__PURE__ */ __name((stage, detail = "") => {
        console.error("GOOGLE_CALLBACK_ERR:", stage, detail);
        return loginPage(c, { error: "Google sign-in failed. Please try again, or use Telegram/email below." });
      }, "fail");
      if (c.req.query("error")) {
        return loginPage(c, { error: "Google sign-in was cancelled. Please try again." });
      }
      const code = c.req.query("code") ?? "";
      const verified = secret ? await verifyOAuthState(secret, c.req.query("state") ?? "", now()) : null;
      const cookieNonce = cookieValue(c.req.header("cookie"), OAUTH_STATE_COOKIE);
      if (!code || !id || !secret || !verified || cookieNonce && cookieNonce !== verified.nonce) {
        return fail("state", !code ? "no-code" : !verified ? "bad-state" : "cookie-mismatch");
      }
      let tokenJson = {};
      let tokenOk = false;
      for (let attempt = 0; attempt < 2 && !tokenOk; attempt++) {
        try {
          const tokenRes = await fetchFn("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
            body: new URLSearchParams({
              code,
              client_id: id,
              client_secret: secret,
              redirect_uri: googleRedirectUri(c),
              grant_type: "authorization_code"
            }).toString()
          });
          tokenJson = await tokenRes.json().catch(() => ({}));
          tokenOk = tokenRes.ok && Boolean(tokenJson.access_token || tokenJson.id_token);
          if (!tokenOk && tokenRes.status < 500)
            break;
        } catch (err) {
          if (attempt === 1)
            return fail("token-network", err instanceof Error ? err.message : "");
        }
      }
      if (!tokenOk)
        return fail("token", tokenJson.error ?? "no-token");
      let info = tokenJson.id_token ? decodeGoogleIdToken(tokenJson.id_token, id, now()) : null;
      if ((!info?.sub || !info?.email) && tokenJson.access_token) {
        const infoRes = await fetchFn("https://openidconnect.googleapis.com/v1/userinfo", {
          headers: { authorization: `Bearer ${tokenJson.access_token}` }
        });
        const userinfo = await infoRes.json().catch(() => ({}));
        if (infoRes.ok && userinfo.sub && userinfo.email)
          info = userinfo;
      }
      if (!info?.sub || !info?.email || info.email_verified === false || info.email_verified === "false") {
        return fail("claims", info?.sub ? "no-email" : "no-sub");
      }
      const user = await upsertUser(env.DB, {
        email: info.email,
        googleSub: info.sub,
        name: info.name ?? "",
        avatarUrl: info.picture ?? null
      }, now().toISOString());
      const session = await createSession(env.DB, user.id, now());
      c.header("set-cookie", sessionCookie(session, secureReq(c)));
      c.header("set-cookie", clearCookie(OAUTH_STATE_COOKIE, secureReq(c)), { append: true });
      return c.redirect(safeNext(verified.next), 302);
    } catch (err) {
      console.error("GOOGLE_CALLBACK_ERR:", err instanceof Error ? err.message : String(err));
      return loginPage(c, { error: "Google sign-in temporarily unavailable. Please try again in a few minutes, or use email/Telegram below." });
    }
  });
  app2.get("/auth/telegram", async (c) => {
    const env = c.env;
    if (!env.BOT_TOKEN)
      return loginPage(c, { error: "Telegram sign-in is not configured yet." });
    const params = {};
    for (const [k, v] of Object.entries(c.req.query()))
      if (typeof v === "string")
        params[k] = v;
    const ok = await verifyTelegramLogin(params, env.BOT_TOKEN, now());
    const telegramId = Number(params.id ?? 0);
    if (!ok || !telegramId)
      return loginPage(c, { error: "Telegram sign-in failed. Please try again." });
    const name = [params.first_name, params.last_name].filter(Boolean).join(" ");
    const user = await upsertTelegramUser(env.DB, {
      telegramId,
      username: params.username ?? "",
      name,
      avatarUrl: params.photo_url ?? null
    }, now().toISOString());
    const session = await createSession(env.DB, user.id, now());
    c.header("set-cookie", sessionCookie(session, secureReq(c)));
    const nextCookie = cookieValue(c.req.header("cookie"), "tg_login_next") ?? void 0;
    return c.redirect(safeNext(params.next ?? nextCookie), 302);
  });
  app2.post("/logout", async (c) => {
    await destroySession(c.env.DB, cookieValue(c.req.header("cookie"), SESSION_COOKIE));
    c.header("set-cookie", clearCookie(SESSION_COOKIE, secureReq(c)));
    return c.redirect("/", 302);
  });
  app2.get("/dashboard", async (c) => {
    const user = await currentUser(c);
    if (!user)
      return c.redirect("/login?next=/dashboard", 302);
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const saved = await listSavedChannels(env.DB, user.id);
    const body = `
<nav class="crumbs"><a href="/">Home</a> / Dashboard</nav>
<h1>Your dashboard</h1>
<p class="page-sub">Signed in as ${esc(user.name || (user.telegram_username ? `@${user.telegram_username}` : user.email))}${user.email.endsWith("@telegram.tgrank.xyz") ? user.telegram_username ? ` (@${esc(user.telegram_username)})` : " (Telegram)" : ` (${esc(user.email)})`}. ${saved.length.toLocaleString("en-US")} saved channel${saved.length === 1 ? "" : "s"}.</p>
<section class="block"><h2>Saved channels</h2>
${saved.length ? channelGrid(saved) : `<p>No saved channels yet. Browse <a href="/trending">trending channels</a> and tap Save on any channel page.</p>`}
</section>
<section class="block prose"><h2>Your channel</h2>
<p>Own a Telegram channel? <a href="/submit">List it free</a> by adding @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} as an administrator.</p>
<form method="post" action="/logout"><button class="btn" type="submit">Log out</button></form>
</section>`;
    return c.html(layout(env, {
      title: `Dashboard | ${siteName}`,
      description: `Your saved Telegram channels on ${siteName}.`,
      path: "/dashboard",
      noindex: true,
      narrow: true
    }, body));
  });
  app2.post("/saved/:slug", async (c) => {
    const origin = c.req.header("origin");
    if (origin && new URL(origin).host !== new URL(c.req.url).host) {
      return c.text("Forbidden", 403);
    }
    const slug = c.req.param("slug").toLowerCase();
    const user = await currentUser(c);
    if (!user)
      return c.redirect(`/login?next=${encodeURIComponent(`/channel/${slug}`)}`, 302);
    const channel = await getChannelBySlug(c.env.DB, slug);
    if (!channel)
      return c.notFound();
    await toggleSavedChannel(c.env.DB, user.id, channel.id, now().toISOString());
    return c.redirect(`/channel/${channel.slug}`, 302);
  });
  app2.get("/", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const origin = siteOrigin(env);
    const safe = /* @__PURE__ */ __name(async (fn, fallback) => {
      try {
        return await fn();
      } catch {
        try {
          return await fn();
        } catch (e) {
          console.error("home section failed", e);
          return fallback;
        }
      }
    }, "safe");
    const [stats, trending, counts, latestPosts, recentlyAdded] = await Promise.all([
      safe(() => siteStats(env.DB), { channels: 0, subscribers: 0, clicks: 0 }),
      safe(() => listTrending(env.DB, 24), []),
      safe(() => categoryCounts(env.DB), {}),
      safe(() => listLatestPosts(env.DB, 10), []),
      safe(() => listNewest(env.DB, 10), [])
    ]);
    const body = `
<h1>Telegram channels</h1>
<p class="page-sub">${stats.channels.toLocaleString("en-US")} channels indexed \xB7 ${formatCount(stats.subscribers)} total members. Ranked by member count.</p>
<p>${esc(siteName)} is a directory of public Telegram channels ranked by subscribers. Pick a category \u2014 crypto, news, tech &amp; AI or gaming \u2014 compare live counts and recent posts, then join through the official Telegram link. Channel owners can list free by adding @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} as a channel admin.</p>
<p>Start with the <a href="/category/crypto-trading">best crypto Telegram channels</a>, browse <a href="/category/news-updates">news channels</a>, or see what is <a href="/trending">trending today</a>.</p>
<div class="tabs"><a href="/" aria-current="page">Top</a><a href="/new">New</a></div>
<div class="layout">${categorySidebar(counts)}<div>
${channelGrid(trending)}
</div></div>
${recentlyAdded.length ? `<section class="block">
<h2>Recently Added</h2>
${channelGrid(recentlyAdded, { showRank: false })}
<p class="page-sub"><a href="/new">View all new channels</a></p>
</section>` : ""}
${latestPosts.length ? `<section class="block">
<h2>Latest Posts</h2>
${postList(latestPosts, void 0, { showChannel: true })}
<p class="page-sub"><a href="/feed">View the full post feed</a></p>
</section>` : ""}
<section class="block prose">
<h2>About ${esc(siteName)}</h2>
<p>${esc(siteName)} is a directory of Telegram channels. Channels are indexed automatically when @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} is added as a channel administrator. Each listing shows the channel description, member count, category and the official join link.</p>
<p>Browse by <a href="/trending">member count</a>, by <a href="/new">date added</a>, or by category. Channel owners can <a href="/submit">submit a channel</a> for free.</p>
<table class="snap-table"><thead><tr><th scope="col">Category</th><th scope="col">What you find</th><th scope="col">Start here</th></tr></thead><tbody>
<tr><td>Crypto &amp; Trading</td><td>News, whale alerts, exchange announcements</td><td><a href="/category/crypto-trading">Crypto channels</a></td></tr>
<tr><td>News &amp; Updates</td><td>Breaking headlines</td><td><a href="/category/news-updates">News channels</a></td></tr>
<tr><td>Tech &amp; AI</td><td>AI tools, dev, startups</td><td><a href="/category/tech-ai">Tech &amp; AI channels</a></td></tr>
</tbody></table>
<h2>Guides</h2>
<ul>
<li><a href="/guides/best-crypto-news-telegram-channels">Best crypto news Telegram channels compared</a></li>
<li><a href="/guides/verify-official-telegram-channel-vs-copycat">Verify an official Telegram channel vs a copycat</a></li>
<li><a href="/guides/how-to-list-telegram-channel-free">How to list your Telegram channel free</a></li>
</ul>
<h2>Frequently asked questions</h2>
<h3>Is ${esc(siteName)} official Telegram?</h3><p>No, ${esc(siteName)} is an independent directory and is not affiliated with Telegram Messenger LLP.</p>
<h3>How are channels ranked?</h3><p>By subscriber count, refreshed from Telegram. Rankings move as channels grow.</p>
<h3>How do I add my channel?</h3><p>Add @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} as a channel admin and pick a category. See the <a href="/guides/how-to-list-telegram-channel-free">free listing guide</a>.</p>
</section>`;
    return c.html(
      layout(
        env,
        {
          title: `Telegram Channels Directory \u2014 Find Top Channels | ${siteName}`,
          description: `Find Telegram channels by category on ${siteName}: live subscriber counts, rankings, recent posts and official join links for crypto, news, AI and more.`,
          path: "/",
          alternates: hubAlternates(),
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "WebSite",
              inLanguage: "en",
              name: siteName,
              alternateName: "tgrank.xyz",
              url: `${origin}/`,
              potentialAction: {
                "@type": "SearchAction",
                target: `${origin}/search?q={search_term_string}`,
                "query-input": "required name=search_term_string"
              }
            },
            {
              "@context": "https://schema.org",
              "@type": "Organization",
              inLanguage: "en",
              name: siteName,
              alternateName: "tgrank.xyz",
              url: `${origin}/`,
              description: `${siteName} is an automatic directory of Telegram channels with official join links, subscriber counts, categories and growth stats.`,
              logo: `${origin}/logo.svg`,
              sameAs: [
                `https://t.me/${env.BOT_USERNAME ?? "Alisaxsbot"}`,
                "https://github.com/twsif8901/tgindex",
                "https://dev.to/tgrank",
                "https://medium.com/@tgrank",
                "https://hashnode.com/@tgrank",
                "https://alternativeto.net/user/tgrank/",
                "https://tgrank.substack.com"
              ]
            }
          ]
        },
        body
      )
    );
  });
  app2.get("/channel/:slug", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const origin = siteOrigin(env);
    const slug = c.req.param("slug");
    let channel = await getChannelBySlug(env.DB, slug.toLowerCase());
    if (!channel || channel.status !== "active")
      return c.notFound();
    [channel] = await healMemberCounts(env, [channel]);
    if (slug !== channel.slug) {
      return c.redirect(`/channel/${encodeURIComponent(channel.slug)}${new URL(c.req.url).search}`, 301);
    }
    const cat = categoryBySlug(channel.category);
    const tags = parseTags(channel);
    const isAdult = channel.is_nsfw === 1 || channel.category === "adult";
    const since7d = new Date(now().getTime() - 7 * 24 * 60 * 60 * 1e3).toISOString();
    const [related, recentPosts, rank, growth, categoryTotal, snapshots, postStats] = await Promise.all([
      listRelated(env.DB, channel.category, channel.chat_id, 6),
      isAdult ? Promise.resolve([]) : listPostsForChannel(env.DB, channel.id, 8),
      categoryRank(env.DB, channel),
      memberGrowth(env.DB, channel.id),
      countByCategory(env.DB, channel.category),
      channelSnapshots(env.DB, channel.id, 7),
      isAdult ? Promise.resolve(null) : channelPostStats(env.DB, channel.id, since7d)
    ]);
    const verified = formatDateEn(channel.last_verified_at ?? channel.last_refreshed_at ?? channel.updated_at);
    const seo = channelSeo({
      ...channel,
      siteName,
      rank,
      categoryTotal,
      countryName: channel.country_code ? COUNTRIES[channel.country_code.toLowerCase()]?.name ?? channel.country_code.toUpperCase() : null,
      lang: channel.lang,
      postsLast7d: postStats ? postStats.posts_last_7d : null,
      lastPostAt: postStats?.last_post_at ? formatDateEn(postStats.last_post_at) : null,
      lastVerifiedAt: verified,
      isAdult
    });
    const growthLabel = growth ? `${growth.delta > 0 ? "+" : ""}${growth.delta.toLocaleString("en-US")}` : "";
    const badgeImage = avatarUrl(channel).startsWith("http") ? avatarUrl(channel) : `${origin}${avatarUrl(channel)}`;
    const badgeSnippet = `<a href="${origin}/channel/${channel.slug}" target="_blank" rel="noopener"><img src="${badgeImage}" alt="Listed on ${esc(siteName)}" width="18" height="18"> Listed on ${esc(siteName)}</a>`;
    const listedUrl = `${origin}/channel/${channel.slug}`;
    const sessionUser = await userFromSession(
      env.DB,
      cookieValue(c.req.header("cookie"), SESSION_COOKIE),
      now()
    ).catch(() => null);
    const savedByUser = sessionUser ? await isChannelSaved(env.DB, sessionUser.id, channel.id).catch(() => false) : false;
    const body = `
<nav class="crumbs"><a href="/">Home</a> / <a href="/category/${cat.slug}">${esc(cat.name)}</a> / ${esc(channel.title)}</nav>
<div class="profile-head">
<img class="avatar" src="${esc(avatarUrl(channel))}" onerror="this.onerror=null;this.src='${esc(avatarFallback(channel))}'" alt="" width="64" height="64" loading="lazy">
<div>
<h1>${esc(seo.h1)}</h1>
<div class="handle">${channel.username ? `@${esc(channel.username)}` : "Private channel"}</div>
<div class="profile-pills"><span class="badge live">Active</span><span class="badge${channel.category === "adult" ? " adult" : ""}">${esc(cat.name)}${channel.category === "adult" ? " \xB7 18+" : ""}</span></div>
</div>
</div>
<div class="cta-row"><a class="btn" href="/go/${esc(channel.slug)}" rel="nofollow noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.9 4.6 18.8 19.3c-.2 1-.8 1.3-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.5-1 .5l.4-5.6L19.8 4.5c.4-.4-.1-.6-.7-.2L6.6 12.2 1.2 10.5c-1.2-.4-1.2-1.2.2-1.7l21-8.1c1-.4 1.8.2 1.5 3.9Z"/></svg>Open in Telegram</a><span class="cta-note">${channel.member_count > 0 ? `${channel.member_count.toLocaleString("en-US")} members` : "Members updating\u2026"}</span><form method="post" action="/saved/${esc(channel.slug)}" style="display:inline"><button class="btn" type="submit">${savedByUser ? "Saved \u2713" : "Save channel"}</button></form></div>
<div class="statbar">
<div class="stat"><b class="mono">${channel.member_count > 0 ? channel.member_count.toLocaleString("en-US") : "\u2014"}</b><span>Members</span></div>
<div class="stat"><b class="mono">#${rank.toLocaleString("en-US")} of ${categoryTotal.toLocaleString("en-US")}</b><span>${esc(cat.name)} rank by members</span></div>
${growth ? `<div class="stat"><b class="mono">${esc(growthLabel)}</b><span>Member growth since ${esc(formatDateEn(growth.since))}</span></div>` : ""}
<div class="stat"><b>${esc(cat.name)}</b><span>Category</span></div>
<div class="stat"><b>Active</b><span>Status</span></div>
<div class="stat"><b class="mono">${esc(verified)}</b><span>Last verified</span></div>
<div class="stat"><b class="mono">${esc(formatDateEn(channel.created_at))}</b><span>Added</span></div>
</div>
<section class="block prose">
<h2>Data Summary</h2>
<p>${esc(seo.summary)}</p>
</section>
${snapshots.length ? `<section class="block">
<h2>Subscriber History</h2>
<table class="snap-table"><thead><tr><th scope="col">Date</th><th scope="col">Subscribers</th></tr></thead><tbody>
${snapshots.map((sn) => `<tr><td class="mono">${esc(formatDateEn(sn.captured_at))}</td><td class="mono">${sn.member_count.toLocaleString("en-US")}</td></tr>`).join("\n")}
</tbody></table>
</section>` : ""}
${recentPosts.length ? `<section class="block">
<h2>Recent Posts</h2>
${postList(recentPosts, channel)}
</section>` : ""}
${channel.description ? `<section class="block prose"><h2>Channel Bio</h2><blockquote><p>${esc(channel.description)}</p></blockquote></section>` : ""}
<section class="block prose">
<h2>About ${esc(channel.title)}</h2>
${seo.about.map((p) => `<p>${esc(p)}</p>`).join("\n")}
</section>
<section class="block prose">
<h2>How to Join ${esc(channel.title)} on Telegram</h2>
<ol class="steps">
<li>Select <strong>Open in Telegram</strong> above. It opens the official link${channel.username ? ` (t.me/${esc(channel.username)})` : ""}.</li>
<li>If Telegram is not installed, install it free from your app store and create an account with your phone number.</li>
<li>Select <strong>Join</strong> in Telegram. You will receive ${esc(channel.title)} posts until you leave or mute the channel.</li>
</ol>
</section>
<section class="block">
<h2>Tags</h2>
${tagPills(tags)}
</section>
<section class="block faq prose">
<h2>${esc(channel.title)} \u2014 FAQ</h2>
${seo.faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n")}
</section>
<section class="block">
<h2>Similar channels</h2>
${channelGrid(related)}
</section>
<section class="block prose">
<h2>Listed on ${esc(siteName)}</h2>
<p>Channel owner? Paste this listing link into your Telegram channel bio and website so members can verify the official @username:</p>
<pre class="snippet"><code>${esc(listedUrl)}</code></pre>
<p>Or add the badge to your own website. It links back to this listing:</p>
<p><a class="badge-preview" href="/channel/${esc(channel.slug)}"><img src="${esc(badgeImage)}" alt="" width="18" height="18" loading="lazy">Listed on ${esc(siteName)}</a></p>
<pre class="snippet"><code>${esc(badgeSnippet)}</code></pre>
</section>`;
    return c.html(
      layout(
        env,
        {
          title: seo.title,
          description: seo.description,
          path: `/channel/${channel.slug}`,
          narrow: true,
          ogType: "profile",
          image: `${origin}${avatarUrl(channel)}`,
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "ProfilePage",
              inLanguage: "en",
              name: seo.title,
              description: seo.description,
              url: `${origin}/channel/${channel.slug}`,
              dateModified: channel.updated_at,
              mainEntity: {
                "@type": "Organization",
                name: channel.title,
                ...channel.username ? { alternateName: `@${channel.username}` } : {},
                url: `${origin}/channel/${channel.slug}`,
                ...channel.username ? { sameAs: [`https://t.me/${channel.username}`] } : {},
                interactionStatistic: {
                  "@type": "InteractionCounter",
                  interactionType: "https://schema.org/FollowAction",
                  userInteractionCount: channel.member_count
                }
              }
            },
            breadcrumbJsonLd(env, [
              { name: "Home", path: "/" },
              { name: cat.name, path: `/category/${cat.slug}` },
              { name: channel.title, path: `/channel/${channel.slug}` }
            ]),
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              inLanguage: "en",
              mainEntity: seo.faqs.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a }
              }))
            }
          ]
        },
        body
      )
    );
  });
  app2.get("/go/:slug", async (c) => {
    const slug = c.req.param("slug");
    const channel = await getChannelBySlug(c.env.DB, slug.toLowerCase());
    if (!channel || channel.status !== "active")
      return c.notFound();
    if (slug !== channel.slug) {
      return c.redirect(`/go/${encodeURIComponent(channel.slug)}${new URL(c.req.url).search}`, 301);
    }
    await incrementClicks(c.env.DB, channel.slug);
    return c.redirect(joinUrl(channel), 302);
  });
  app2.get("/category/:slug", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const cat = CATEGORIES.find((x) => x.slug === c.req.param("slug"));
    if (!cat)
      return c.notFound();
    const page = Math.max(1, Number(c.req.query("page") ?? 1) || 1);
    const [channels, total] = await Promise.all([
      listByCategory(env.DB, cat.slug, PAGE_SIZE, (page - 1) * PAGE_SIZE),
      countByCategory(env.DB, cat.slug)
    ]);
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const topPicks = page === 1 ? channels.slice(0, 10) : [];
    const relatedCats = CATEGORIES.filter((x) => x.slug !== cat.slug).slice(0, 6);
    const faq = cat.slug === "crypto-trading" ? [
      ["Which crypto channel is best for news?", "Start with a headlines feed plus one full-article source, then compare subscriber counts and recent posts on each listing."],
      ["Are signal channels safe?", "Treat guaranteed-profit claims as scams. Never share your Telegram login code or send funds to a channel admin. Nothing here is financial advice."],
      ["How often are counts updated?", "Counts refresh from Telegram and rankings move as channels grow."]
    ] : cat.slug === "adult" ? [
      [`Does ${siteName} host adult content?`, "No. This page shows listings, profile pictures and official join links only \u2014 never adult posts or previews."],
      ["Why are there no post previews?", "By design, for safety. Content stays inside Telegram, where each channel's own rules apply."],
      ["How do I report a channel?", "Use the report and DMCA page. Illegal or non-consensual content is removed."]
    ] : [
      [`Are ${cat.name.toLowerCase()} Telegram channels free to join?`, `Most public ${cat.name.toLowerCase()} channels listed on ${siteName} are free to join with a Telegram account. Always check a channel's own description before paying for anything, and never share your Telegram login code with a channel admin.`],
      [`How do I join a ${cat.name.toLowerCase()} Telegram channel?`, `Open a channel listing above, check its member count and recent posts, then use the official join link to open it in Telegram and tap Join. You can leave or mute a channel at any time from its profile.`],
      [`How does ${siteName} rank these channels?`, `Channels are sorted by recorded member count, largest first, from real subscriber snapshots. ${siteName} does not estimate growth or sell ranking positions; see the trending report for measured growth.`]
    ];
    const guide = page === 1 && topPicks.length ? `
<section class="block prose">
<h2>Top ${esc(cat.name)} channels right now</h2>
<p>The largest ${esc(cat.name.toLowerCase())} channels in the directory, ranked by members. Open a listing for recent posts and the official join link before you subscribe.</p>
<ol>${topPicks.map((ch) => `<li><a href="/channel/${esc(ch.slug)}">${esc(ch.title)}</a>${ch.username ? ` <span class="handle">@${esc(ch.username)}</span>` : ""} \u2014 ${(ch.member_count ?? 0).toLocaleString("en-US")} members</li>`).join("")}</ol>
${cat.slug === "crypto-trading" ? `<p>New here? Compare <a href="/channel/watcherguru">Watcher Guru</a> with other breaking-news feeds, then check the <a href="/reports/trending">trending report</a> for fast-growing channels. Read our <a href="/guides/best-crypto-news-telegram-channels">crypto news channels guide</a>.</p>
<table class="snap-table"><thead><tr><th scope="col">Need</th><th scope="col">Channel type</th><th scope="col">Example on ${esc(siteName)}</th></tr></thead><tbody>
<tr><td>Fast headlines</td><td>News</td><td><a href="/channel/watcherguru">Watcher Guru</a></td></tr>
<tr><td>Full articles</td><td>News</td><td>Cointelegraph</td></tr>
<tr><td>Large transfers</td><td>Whale alerts</td><td>Whale Alert</td></tr>
<tr><td>Listings and notices</td><td>Exchange official</td><td>Binance Announcements</td></tr>
</tbody></table>` : ""}
${cat.slug === "adult" ? `<h2>Adult subcategories</h2><p>${ADULT_SUBCATEGORIES.map((s) => `<a href="/category/adult/${s.slug}">Best ${esc(s.name)} Telegram Channels</a>`).join(" \xB7 ")}</p><table class="snap-table"><thead><tr><th scope="col">Check</th><th scope="col">Why</th></tr></thead><tbody>
<tr><td>Exact @username</td><td>Copycats reuse names and logos</td></tr>
<tr><td>Subscriber count</td><td>Size, not quality or safety</td></tr>
<tr><td>Category tag</td><td>Match your interest</td></tr>
<tr><td>Report link</td><td>Flag illegal or non-consensual content for removal via <a href="/dmca">DMCA &amp; content removal</a></td></tr>
</tbody></table>` : ""}
<h2>Choosing a channel safely</h2>
<p>Prefer channels with a clear name, a public @username and regular posts. Be careful with any channel promising guaranteed profits, free money or account recovery \u2014 those are common scam patterns, especially in finance topics. Compare a few listings, check the <a href="/reports/trending">fastest growing channels report</a>, and browse <a href="/trending">trending channels</a> or the <a href="/html-sitemap">full directory index</a> for related topics.</p>
<h2>Related categories</h2>
<p>${relatedCats.map((x) => `<a href="/category/${x.slug}">Best ${esc(x.name)} Telegram Channels</a>`).join(" \xB7 ")}</p>
${isLocalizedCategory(cat.slug) ? languageLinks(cat.slug, "en", "This category in other languages") : ""}
<h2>Frequently asked questions</h2>
${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}
</section>` : "";
    const body = `
<nav class="crumbs"><a href="/">Home</a> / ${esc(cat.name)}</nav>
<h1>Best ${esc(cat.name)} Telegram Channels${page > 1 ? ` \u2014 Page ${page}` : ""}</h1>
<p class="page-sub">${cat.slug === "crypto-trading" ? "These are the most-subscribed public crypto Telegram channels on " + esc(siteName) + ", covering breaking news, trading discussion, whale and on-chain alerts and official exchange announcements. Always check the exact @username before joining \u2014 copycat channels reuse names and logos. Nothing here is financial advice." : cat.slug === "adult" ? "Adults only (18+). This page lists public adult Telegram channels by subscriber count with official join links and profile pictures. " + esc(siteName) + " never shows adult posts or previews \u2014 content stays inside Telegram, where each channel's own rules apply. Leave now if you are under 18 or adult content is illegal where you live." : esc(cat.intro)} ${total.toLocaleString("en-US")} channels are currently listed in this category, sorted by members.</p>
${categoryPills()}
${channelGrid(channels)}
${pager(`/category/${cat.slug}`, page, totalPages)}${guide}`;
    return c.html(
      layout(
        env,
        {
          title: cat.slug === "crypto-trading" ? "Best Crypto Telegram Channels \u2014 News, Trading & Whale Alerts" : cat.slug === "adult" ? "Best Adult Telegram Channels | TGRank" : `Best ${cat.name} Telegram Channels | ${siteName}`,
          description: cat.slug === "crypto-trading" ? "Compare the best crypto Telegram channels by subscribers and rank: breaking news, trading, whale alerts and official exchange announcements, updated daily." : cat.slug === "adult" ? "Browse adult 18+ Telegram channels with subscriber counts and official join links. Adults only; TGRank shows listings only, never adult posts or previews." : `Join the best ${cat.name.toLowerCase()} Telegram channels \u2014 ${total.toLocaleString("en-US")} verified channels with official join links and live subscriber counts on ${siteName}.`,
          path: `/category/${cat.slug}${page > 1 ? `?page=${page}` : ""}`,
          prevPath: page > 1 ? `/category/${cat.slug}${page > 2 ? `?page=${page - 1}` : ""}` : void 0,
          nextPath: page < totalPages ? `/category/${cat.slug}?page=${page + 1}` : void 0,
          noindex: total < SITEMAP_MIN_CHANNELS,
          alternates: isLocalizedCategory(cat.slug) ? categoryAlternates(cat.slug, page) : void 0,
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              inLanguage: "en",
              name: `${cat.name} Telegram Channels`
            },
            itemListJsonLd(env, channels),
            breadcrumbJsonLd(env, [
              { name: "Home", path: "/" },
              { name: cat.name, path: `/category/${cat.slug}` }
            ]),
            ...page === 1 ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }] : []
          ]
        },
        body
      )
    );
  });
  app2.get("/category/adult/:sub", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const sub = adultSubcategoryBySlug(c.req.param("sub"));
    if (!sub)
      return c.notFound();
    const all = await listByCategory(env.DB, "adult", 100, 0);
    const { matched, related } = matchAdultSubcategory(sub, all);
    const shown = matched.length ? matched : all.slice(0, 12);
    const fillers = matched.length && matched.length < 8 ? related.slice(0, 8 - matched.length) : [];
    const siblings = ADULT_SUBCATEGORIES.filter((s) => s.slug !== sub.slug);
    const faq = [
      [`What are the best ${sub.name.toLowerCase()} Telegram channels?`, `The channels above are ranked by real subscriber count on ${siteName}. Open a listing to check the exact @username and official join link before subscribing.`],
      [`Does ${siteName} host adult content?`, "No. This page shows listings, profile pictures and official join links only \u2014 never adult posts or previews. Content stays inside Telegram."],
      ["How do I report a channel?", "Use the report and DMCA page. Illegal or non-consensual content is removed."]
    ];
    const body = `
<nav class="crumbs"><a href="/">Home</a> / <a href="/category/adult">Adult 18+</a> / ${esc(sub.name)}</nav>
<h1>Best ${esc(sub.name)} Telegram Channels</h1>
<p class="page-sub">Adults only (18+). Browse ${esc(sub.focus)}, ranked by subscriber count with official join links and profile pictures. ${matched.length.toLocaleString("en-US")} matching channels are currently listed on ${esc(siteName)}, sorted by members. Leave now if you are under 18 or adult content is illegal where you live.</p>
${categoryPills()}
${channelGrid(shown)}
${fillers.length ? `<section class="block"><h2>More adult channels</h2>${channelGrid(fillers, { showRank: false })}</section>` : ""}
<section class="block prose">
<h2>Choosing a ${esc(sub.name.toLowerCase())} channel safely</h2>
<p>Check the exact @username before joining \u2014 copycat channels reuse names and logos. Prefer channels with a clear name and a public @username, never share your Telegram login code, and report illegal or non-consensual content via <a href="/dmca">DMCA &amp; content removal</a>. See all <a href="/category/adult">best adult Telegram channels</a> or browse <a href="/trending">trending channels</a>.</p>
<h2>More adult subcategories</h2>
<p>${siblings.map((s) => `<a href="/category/adult/${s.slug}">Best ${esc(s.name)} Telegram Channels</a>`).join(" \xB7 ")}</p>
<h2>Frequently asked questions</h2>
${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}
</section>`;
    return c.html(
      layout(
        env,
        {
          title: `Best ${sub.name} Telegram Channels | ${siteName}`,
          description: `Browse the best ${sub.name.toLowerCase()} Telegram channels \u2014 ${esc(sub.focus)}, with subscriber counts and official join links on ${siteName}. Adults 18+ only.`,
          path: `/category/adult/${sub.slug}`,
          noindex: all.length < SITEMAP_MIN_CHANNELS,
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              inLanguage: "en",
              name: `${sub.name} Telegram Channels`
            },
            itemListJsonLd(env, shown),
            breadcrumbJsonLd(env, [
              { name: "Home", path: "/" },
              { name: "Adult 18+", path: "/category/adult" },
              { name: sub.name, path: `/category/adult/${sub.slug}` }
            ]),
            { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
          ]
        },
        body
      )
    );
  });
  app2.get("/:lang{es|pt|ru|ar|hi|id}", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const locale = localeByCode(c.req.param("lang"));
    if (!locale)
      return c.notFound();
    const counts = await categoryCounts(env.DB);
    const cards = LOCALIZED_CATEGORY_SLUGS.map((slug) => {
      const copy = LOCALIZED_COPY[locale.code][slug];
      return `<li><a href="${localizedPath(locale.code, slug)}" hreflang="${locale.code}">${esc(copy.title.replace(/ \| TGRank$/, ""))}</a> <small>${(counts.get(slug) ?? 0).toLocaleString("en-US")}</small></li>`;
    }).join("");
    const body = `
<nav class="crumbs"><a href="/">${esc(locale.ui.home)}</a> / ${esc(locale.name)}</nav>
<h1>${esc(locale.hubTitle)} | ${esc(siteName)}</h1>
<p class="page-sub">${esc(locale.hubIntro)}</p>
<section class="block prose"><ul>${cards}</ul>
<p>${LOCALES.filter((l) => l.code !== locale.code).map((l) => `<a href="/${l.code}" hreflang="${l.code}" lang="${l.code}">${esc(l.name)}</a>`).join(" \xB7 ")} \xB7 <a href="/" hreflang="en" lang="en">English</a></p></section>`;
    return c.html(layout(env, {
      title: `${locale.hubTitle} | ${siteName}`,
      description: locale.hubIntro,
      path: `/${locale.code}`,
      lang: locale.code,
      dir: locale.dir,
      ogLocale: locale.ogLocale,
      alternates: hubAlternates(),
      jsonLd: [
        { "@context": "https://schema.org", "@type": "CollectionPage", inLanguage: locale.code, name: locale.hubTitle },
        breadcrumbJsonLd(env, [{ name: locale.ui.home, path: "/" }, { name: locale.name, path: `/${locale.code}` }], locale.code)
      ]
    }, body));
  });
  app2.get("/:lang{es|pt|ru|ar|hi|id}/category/:slug", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const locale = localeByCode(c.req.param("lang"));
    const slug = c.req.param("slug");
    if (!locale || !isLocalizedCategory(slug))
      return c.notFound();
    const copy = LOCALIZED_COPY[locale.code][slug];
    const fill = /* @__PURE__ */ __name((t) => t.replaceAll("{site}", siteName), "fill");
    const page = Math.max(1, Number(c.req.query("page") ?? 1) || 1);
    const [channels, total] = await Promise.all([
      listByCategory(env.DB, slug, PAGE_SIZE, (page - 1) * PAGE_SIZE),
      countByCategory(env.DB, slug)
    ]);
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const faq = copy.faq.map(([q, a]) => [fill(q), fill(a)]);
    const topPicks = page === 1 ? channels.slice(0, 10) : [];
    const related = LOCALIZED_CATEGORY_SLUGS.filter((x) => x !== slug);
    const body = `
<nav class="crumbs"><a href="/${locale.code}">${esc(locale.ui.home)}</a> / ${esc(copy.name)}</nav>
<h1>${esc(copy.title.replace(/ \| TGRank$/, ""))}${page > 1 ? ` \u2014 ${page}` : ""}</h1>
<p class="page-sub">${esc(fill(copy.intro))} ${esc(locale.ui.listed.replace("{count}", total.toLocaleString("en-US")))}</p>
${channelGrid(channels, { labels: locale.ui })}
${pager(localizedPath(locale.code, slug), page, totalPages)}
${page === 1 ? `<section class="block prose">
${topPicks.length ? `<h2>${esc(locale.ui.top)}</h2><ol>${topPicks.map((ch) => `<li><a href="/channel/${esc(ch.slug)}">${esc(ch.title)}</a>${ch.username ? ` <span class="handle">@${esc(ch.username)}</span>` : ""} \u2014 ${(ch.member_count ?? 0).toLocaleString("en-US")} ${esc(locale.ui.members)}</li>`).join("")}</ol>` : ""}
<h2>${esc(locale.ui.safety)}</h2><p>${esc(locale.ui.safetyBody)}</p>
<h2>${esc(locale.ui.related)}</h2>
<p>${related.map((x) => `<a href="${localizedPath(locale.code, x)}" hreflang="${locale.code}">${esc(LOCALIZED_COPY[locale.code][x].title.replace(/ \| TGRank$/, ""))}</a>`).join(" \xB7 ")}</p>
<h2>${esc(locale.ui.faq)}</h2>
${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}
</section>
${languageLinks(slug, locale.code, locale.ui.otherLanguages)}` : ""}`;
    return c.html(layout(env, {
      title: copy.title,
      description: fill(copy.description),
      path: `${localizedPath(locale.code, slug)}${page > 1 ? `?page=${page}` : ""}`,
      prevPath: page > 1 ? `${localizedPath(locale.code, slug)}${page > 2 ? `?page=${page - 1}` : ""}` : void 0,
      nextPath: page < totalPages ? `${localizedPath(locale.code, slug)}?page=${page + 1}` : void 0,
      noindex: total < SITEMAP_MIN_CHANNELS,
      lang: locale.code,
      dir: locale.dir,
      ogLocale: locale.ogLocale,
      alternates: categoryAlternates(slug, page),
      jsonLd: [
        { "@context": "https://schema.org", "@type": "CollectionPage", inLanguage: locale.code, name: copy.title },
        itemListJsonLd(env, channels, locale.code),
        breadcrumbJsonLd(env, [
          { name: locale.ui.home, path: `/${locale.code}` },
          { name: copy.name, path: localizedPath(locale.code, slug) }
        ], locale.code),
        ...page === 1 ? [{ "@context": "https://schema.org", "@type": "FAQPage", inLanguage: locale.code, mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }] : []
      ]
    }, body));
  });
  app2.get("/tag/:slug", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const tag = c.req.param("slug");
    const normalizedTag = normalizeTagSlug(tag);
    if (normalizedTag !== tag) {
      const pageQuery = c.req.query("page");
      return c.redirect(`/tag/${normalizedTag}${pageQuery ? `?page=${encodeURIComponent(pageQuery)}` : ""}`, 301);
    }
    const label = tagLabel(tag);
    const page = Math.max(1, Number(c.req.query("page") ?? 1) || 1);
    const [channels, total] = await Promise.all([
      listByTag(env.DB, tag, PAGE_SIZE, (page - 1) * PAGE_SIZE),
      countByTag(env.DB, tag)
    ]);
    if (total === 0)
      return c.notFound();
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const pillar = channels.length ? categoryBySlug(channels[0].category) : null;
    const body = `
<nav class="crumbs"><a href="/">Home</a> / Tags / ${esc(label)}</nav>
<h1>${esc(label)} \u2014 Telegram Channel Links</h1>
<p class="page-sub">Telegram channels matching \u201C${esc(label.toLowerCase())}\u201D, verified automatically by @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} and sorted by members.${pillar ? ` For the full ranked list, see the <a href="/category/${pillar.slug}">Best ${esc(pillar.name)} Telegram Channels</a> category.` : ""}</p>
${channelGrid(channels)}
${pager(`/tag/${tag}`, page, totalPages)}`;
    return c.html(
      layout(
        env,
        {
          title: `${label} Telegram Channel Links | ${siteName}`,
          description: `Find Telegram channels for ${label.toLowerCase()} \u2014 ${total.toLocaleString("en-US")} verified channels with official join links on ${siteName}.`,
          path: `/tag/${tag}${page > 1 ? `?page=${page}` : ""}`,
          prevPath: page > 1 ? `/tag/${tag}${page > 2 ? `?page=${page - 1}` : ""}` : void 0,
          nextPath: page < totalPages ? `/tag/${tag}?page=${page + 1}` : void 0,
          noindex: total < 10,
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              inLanguage: "en",
              name: `${label} Telegram Channels`
            },
            itemListJsonLd(env, channels),
            breadcrumbJsonLd(env, [
              { name: "Home", path: "/" },
              { name: label, path: `/tag/${tag}` }
            ])
          ]
        },
        body
      )
    );
  });
  app2.get("/feed", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const posts = await listLatestPosts(env.DB, 30);
    const body = `
<nav class="crumbs"><a href="/">Home</a> / Latest Posts</nav>
<h1>Latest Telegram Channel Posts</h1>
<p class="page-sub">Recent posts from indexed non-adult Telegram channels, newest first. Select a channel name for its full listing, or open the original post on Telegram.</p>
${posts.length ? postList(posts, void 0, { showChannel: true }) : `<div class="rank-list"><p class="empty">No posts yet. Posts appear here automatically as indexed channels publish.</p></div>`}`;
    return c.html(
      layout(
        env,
        {
          title: `Latest Telegram Channel Posts | ${siteName}`,
          description: `Recent posts from Telegram channels indexed on ${siteName} \u2014 news, sports, AI, crypto and more.`,
          path: "/feed",
          noindex: true
        },
        body
      )
    );
  });
  app2.get("/country/:code", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const code = c.req.param("code").toLowerCase();
    const country = COUNTRIES[code];
    if (!country)
      return c.notFound();
    const page = Math.max(1, Number(c.req.query("page") ?? 1) || 1);
    const [channels, total] = await Promise.all([
      listByCountry(env.DB, code, PAGE_SIZE, (page - 1) * PAGE_SIZE),
      countByCountry(env.DB, code)
    ]);
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const body = `
<nav class="crumbs"><a href="/">Home</a> / ${esc(country.name)}</nav>
<h1>Best ${esc(country.name)} Telegram Channels${page > 1 ? ` \u2014 Page ${page}` : ""}</h1>
<p class="page-sub">${esc(country.intro)} ${total.toLocaleString("en-US")} channels are currently listed for ${esc(country.name)}, sorted by members.</p>
<div class="pills">${Object.entries(COUNTRIES).map(([cc, co]) => `<a class="pill" href="/country/${cc}"${cc === code ? ' aria-current="page"' : ""}>${esc(co.name)}</a>`).join("")}</div>
${channelGrid(channels)}
${pager(`/country/${code}`, page, totalPages)}`;
    return c.html(
      layout(
        env,
        {
          title: `Best ${country.name} Telegram Channels | ${siteName}`,
          description: `Join the best ${country.name} Telegram channels \u2014 ${total.toLocaleString("en-US")} verified channels with official join links and live subscriber counts on ${siteName}.`,
          path: `/country/${code}${page > 1 ? `?page=${page}` : ""}`,
          prevPath: page > 1 ? `/country/${code}${page > 2 ? `?page=${page - 1}` : ""}` : void 0,
          nextPath: page < totalPages ? `/country/${code}?page=${page + 1}` : void 0,
          noindex: total < SITEMAP_MIN_CHANNELS,
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              inLanguage: "en",
              name: `${country.name} Telegram Channels`
            },
            itemListJsonLd(env, channels),
            breadcrumbJsonLd(env, [
              { name: "Home", path: "/" },
              { name: country.name, path: `/country/${code}` }
            ])
          ]
        },
        body
      )
    );
  });
  const listPage = /* @__PURE__ */ __name((kind) => async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const listed = kind === "trending" ? await listTrending(env.DB, 48) : await listNewest(env.DB, 48);
    const channels = kind === "new" ? await healMemberCounts(env, listed) : listed;
    const heading = kind === "trending" ? "Trending Telegram Channels" : "New Telegram Channels";
    const intro = kind === "trending" ? "The most-subscribed Telegram channels in the directory right now, ranked by live subscriber count." : `The newest Telegram channels auto-indexed by @${env.BOT_USERNAME ?? "Alisaxsbot"}, most recent first.`;
    const body = `<nav class="crumbs"><a href="/">Home</a> / ${heading}</nav><h1>${heading}</h1><p class="page-sub">${esc(intro)}</p>${kind === "trending" ? `<p>Every channel here also appears in its category \u2014 try <a href="/category/tech-ai">Tech &amp; AI</a> or the full <a href="/html-sitemap">HTML sitemap</a>.</p>` : ""}<div class="tabs"><a href="/trending"${kind === "trending" ? ' aria-current="page"' : ""}>Top</a><a href="/new"${kind === "new" ? ' aria-current="page"' : ""}>New</a></div>${categoryPills()}${channelGrid(channels)}`;
    return c.html(
      layout(
        env,
        {
          title: `${kind === "trending" ? "Trending" : "New"} Telegram Channels | ${siteName}`,
          description: `${intro} Official join links and subscriber counts on ${siteName}.`,
          path: `/${kind}`,
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              inLanguage: "en",
              name: heading
            },
            itemListJsonLd(env, channels)
          ]
        },
        body
      )
    );
  }, "listPage");
  app2.get("/trending", listPage("trending"));
  app2.get("/new", listPage("new"));
  app2.get("/reports/trending", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const growing = await listFastestGrowing(env.DB, 50);
    const hasGrowth = growing.length > 0;
    const channels = hasGrowth ? growing : await listTrending(env.DB, 24);
    const rows = growing.map(
      (ch, i) => `<tr><td class="mono">${i + 1}</td><td><a href="/channel/${esc(ch.slug)}">${esc(ch.title)}</a>${ch.username ? ` <span class="handle">@${esc(ch.username)}</span>` : ""}</td><td>${esc(categoryBySlug(ch.category).name)}</td><td class="mono">${ch.member_count.toLocaleString("en-US")}</td><td class="mono">${ch.growth_delta > 0 ? "+" : ""}${ch.growth_delta.toLocaleString("en-US")}</td><td class="mono">${esc(formatDateEn(ch.growth_since))} \u2013 ${esc(formatDateEn(ch.growth_until))}</td></tr>`
    ).join("\n");
    const body = `
<nav class="crumbs"><a href="/">Home</a> / Reports / Trending</nav>
<h1>Fastest Growing Telegram Channels</h1>
<p class="page-sub">${hasGrowth ? "Ranked by real subscriber growth between the two most recent recorded member-count snapshots for each channel. Channels need at least two snapshots to appear here \u2014 no growth figure is ever estimated." : "Growth tracking has just started: a channel needs at least two recorded member-count snapshots before its growth can be measured, and none qualify yet. Until then, this report shows the largest channels by member count instead \u2014 no growth figure is ever estimated."}</p>
${hasGrowth ? `<table class="snap-table"><thead><tr><th scope="col">#</th><th scope="col">Channel</th><th scope="col">Category</th><th scope="col">Members</th><th scope="col">Growth</th><th scope="col">Measured</th></tr></thead><tbody>
${rows}
</tbody></table>` : channelGrid(channels)}
<section class="block prose">
<h2>How this report works</h2>
<p>${esc(siteName)} records a member-count snapshot when a channel is indexed and refreshes it automatically over time. This report compares the two most recent snapshots per channel and ranks by the difference. See <a href="/about">how ${esc(siteName)} ranks channels</a>, browse <a href="/trending">trending channels by member count</a>, or <a href="/submit">submit your channel</a> to start tracking.</p>
</section>`;
    return c.html(
      layout(
        env,
        {
          title: `Fastest Growing Telegram Channels \u2014 Trending Report | ${siteName}`,
          description: `The fastest growing Telegram channels on ${siteName}, ranked by real subscriber growth from recorded member-count snapshots.`,
          path: "/reports/trending",
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              inLanguage: "en",
              name: "Fastest Growing Telegram Channels"
            },
            itemListJsonLd(env, channels),
            breadcrumbJsonLd(env, [
              { name: "Home", path: "/" },
              { name: "Trending Report", path: "/reports/trending" }
            ])
          ]
        },
        body
      )
    );
  });
  app2.get("/search", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const q = (c.req.query("q") ?? "").trim();
    const channels = q ? await searchChannels(env.DB, q.replace(/^@/, ""), 48) : [];
    const body = `
<nav class="crumbs"><a href="/">Home</a> / Search</nav>
<h1>Search Telegram Channels</h1>
<form class="search" action="/search" method="get" role="search" >
<input type="search" name="q" value="${esc(q)}" placeholder="Search channels, @username, keywords\u2026" aria-label="Search Telegram channels">
<button class="btn" type="submit">Search</button>
</form>
${q ? `<p>${channels.length} result${channels.length === 1 ? "" : "s"} for \u201C${esc(q)}\u201D</p>${channelGrid(channels)}` : `<p>Enter a channel name, @username or keyword.</p>${categoryPills()}`}`;
    return c.html(
      layout(
        env,
        {
          title: q ? `Search: ${q} | ${siteName}` : `Search Telegram Channels | ${siteName}`,
          description: `Search verified Telegram channels by name, username or keyword on ${siteName}.`,
          path: "/search",
          noindex: true
        },
        body
      )
    );
  });
  app2.get("/html-sitemap", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const page = Math.max(1, Number(c.req.query("page") ?? 1) || 1);
    const PER_PAGE = 100;
    const [counts, countryCounts2, all, total, tagStats] = await Promise.all([
      categoryCounts(env.DB),
      countryCounts(env.DB),
      listAllChannels(env.DB, PER_PAGE, (page - 1) * PER_PAGE),
      countActive(env.DB),
      tagSitemapStats(env.DB)
    ]);
    const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
    const tags = [...tagStats.entries()].filter(([, s]) => s.count >= SITEMAP_MIN_CHANNELS).map(([t]) => t).sort();
    const mainPages = [
      ["/", "Home \u2014 Top Telegram Channels"],
      ["/trending", "Trending Telegram Channels"],
      ["/new", "New Telegram Channels"],
      ["/reports/trending", "Fastest Growing Telegram Channels"],
      ["/feed", "Latest Telegram Channel Posts"],
      ["/submit", "Submit Your Telegram Channel"],
      ["/about", `About ${siteName}`],
      ["/contact", "Contact"],
      ["/privacy-policy", "Privacy Policy"],
      ["/terms", "Terms of Service"],
      ["/dmca", "DMCA & Content Removal"],
      ["/guides", "Telegram Channel Guides"],
      ["/tools", "Free Telegram Channel Tools"],
      ["/tools/copycat-checker", "Copycat Checker"],
      ["/guides/best-crypto-news-telegram-channels", "Best Crypto News Telegram Channels Guide"],
      ["/guides/verify-official-telegram-channel-vs-copycat", "Verify Official Channel vs Copycat Guide"],
      ["/guides/how-to-list-telegram-channel-free", "How to List Your Telegram Channel Free"],
      ["/sitemap-main.xml", "XML Sitemap"],
      ["/rss.xml", "RSS Feed"]
    ];
    const body = `
<nav class="crumbs"><a href="/">Home</a> / HTML Sitemap</nav>
<h1>${esc(siteName)} HTML Sitemap</h1>
<p class="page-sub">Every main page, category, country hub, topic and channel on ${esc(siteName)} \u2014 ${total.toLocaleString("en-US")} channels, page ${page} of ${totalPages}.</p>
<div class="sitemap-grid">
<section><h2>Main Pages</h2><ul>${mainPages.map(([href, label]) => `<li><a href="${href}">${esc(label)}</a></li>`).join("")}</ul></section>
<section><h2>Categories</h2><ul>${CATEGORIES.map((cat) => `<li><a href="/category/${cat.slug}">Best ${esc(cat.name)} Telegram Channels</a> <small>${(counts.get(cat.slug) ?? 0).toLocaleString("en-US")}</small></li>`).join("")}</ul></section>
<section><h2>Adult Subcategories</h2><ul>${ADULT_SUBCATEGORIES.map((s) => `<li><a href="/category/adult/${s.slug}">Best ${esc(s.name)} Telegram Channels</a></li>`).join("")}</ul></section>
<section><h2>Languages</h2><ul>${LOCALES.flatMap((l) => [`<li><a href="/${l.code}" hreflang="${l.code}" lang="${l.code}">${esc(l.hubTitle)}</a></li>`, ...LOCALIZED_CATEGORY_SLUGS.map((slug) => `<li><a href="${localizedPath(l.code, slug)}" hreflang="${l.code}" lang="${l.code}">${esc(LOCALIZED_COPY[l.code][slug].title.replace(/ \| TGRank$/, ""))}</a></li>`)]).join("")}</ul></section>
<section><h2>Countries</h2><ul>${Object.entries(COUNTRIES).map(([code, co]) => `<li><a href="/country/${code}">Best ${esc(co.name)} Telegram Channels</a> <small>${(countryCounts2.get(code) ?? 0).toLocaleString("en-US")}</small></li>`).join("")}</ul></section>
<section><h2>Topics</h2><ul>${tags.map((t) => `<li><a href="/tag/${esc(t)}">${esc(t.replace(/-/g, " "))}</a></li>`).join("")}</ul></section>
<section><h2>All Channels (${page}/${totalPages})</h2><ul>${all.map((ch) => `<li><a href="/channel/${esc(ch.slug)}">${esc(ch.title)}</a>${ch.username ? ` <small>@${esc(ch.username)}</small>` : ""}</li>`).join("")}</ul></section>
</div>${pager("/html-sitemap", page, totalPages)}`;
    return c.html(
      layout(
        env,
        {
          title: `HTML Sitemap${page > 1 ? ` \u2014 Page ${page}` : ""} | ${siteName}`,
          description: `HTML sitemap for ${siteName} \u2014 all categories, country hubs, topics, main pages and every Telegram channel.`,
          path: `/html-sitemap${page > 1 ? `?page=${page}` : ""}`,
          prevPath: page > 1 ? `/html-sitemap${page > 2 ? `?page=${page - 1}` : ""}` : void 0,
          nextPath: page < totalPages ? `/html-sitemap?page=${page + 1}` : void 0,
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              inLanguage: "en",
              name: `${siteName} HTML Sitemap`
            },
            breadcrumbJsonLd(env, [
              { name: "Home", path: "/" },
              { name: "HTML Sitemap", path: "/html-sitemap" }
            ])
          ]
        },
        body
      )
    );
  });
  const guidePage = /* @__PURE__ */ __name(async (c, slug) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const origin = siteOrigin(env);
    const bot = env.BOT_USERNAME ?? "Alisaxsbot";
    const [crypto2, news, stats] = await Promise.all([
      listByCategory(env.DB, "crypto-trading", 10, 0),
      listByCategory(env.DB, "news-updates", 5, 0),
      siteStats(env.DB)
    ]);
    const pick = /* @__PURE__ */ __name(async (s) => {
      const ch = await getChannelBySlug(env.DB, s);
      return ch && ch.status === "active" ? ch : null;
    }, "pick");
    const wg = await pick("watcherguru");
    const ct = await pick("cointelegraph");
    const chLink = /* @__PURE__ */ __name((ch, fallback) => ch ? `<a href="/channel/${esc(ch.slug)}">${esc(ch.title)}</a>${ch.username ? ` <span class="handle">@${esc(ch.username)}</span>` : ""} \u2014 ${ch.member_count.toLocaleString("en-US")} members` : fallback, "chLink");
    const topCrypto = crypto2.slice(0, 5).map((ch) => `<li>${chLink(ch, esc(ch.title))}</li>`).join("");
    let title = "", description = "", body = "";
    if (slug === "best-crypto-news-telegram-channels") {
      title = "Best Crypto News Telegram Channels Compared | " + siteName;
      description = "Compare breaking-news, whale-alert and official exchange Telegram channels by subscribers and rank, with a copycat check before you join.";
      body = `<nav class="crumbs"><a href="/">Home</a> / Guides / Crypto News Channels</nav>
<h1>Best Crypto News Telegram Channels Compared</h1>
<p>Fast crypto headlines, whale alerts and official exchange notices are three different jobs. This guide compares them using live ${esc(siteName)} listings \u2014 ${stats.channels.toLocaleString("en-US")} channels indexed in total \u2014 so you can pick the right feed instead of joining every channel with "crypto" in its name.</p>
<table class="snap-table"><thead><tr><th scope="col">Type</th><th scope="col">Best for</th><th scope="col">Watch out</th></tr></thead><tbody>
<tr><td>Breaking news</td><td>Headlines within minutes</td><td>Copycats reuse news logos</td></tr>
<tr><td>Whale / on-chain alerts</td><td>Large transfers and wallet moves</td><td>Alerts are data, not trading advice</td></tr>
<tr><td>Official exchange</td><td>Listings, maintenance, security notices</td><td>Fake support admins in comments</td></tr>
</tbody></table>
<h2>Start with these listings</h2>
<ul><li>${chLink(wg, "Watcher Guru \u2014 see the crypto category")}</li><li>${chLink(ct, "Cointelegraph \u2014 see the crypto category")}</li></ul>
<h2>Largest crypto channels right now</h2><ol>${topCrypto}</ol>
<h2>Copycat check</h2>
<p>Before joining, compare the exact @username character by character and read our <a href="/guides/verify-official-telegram-channel-vs-copycat">official vs copycat checklist</a>. Then browse the full <a href="/category/crypto-trading">crypto &amp; trading category</a> and the <a href="/reports/trending">trending report</a>. Nothing here is financial advice.</p>`;
    } else if (slug === "verify-official-telegram-channel-vs-copycat") {
      title = "Verify an Official Telegram Channel vs a Copycat | " + siteName;
      description = "Step-by-step checklist to check a Telegram channel @username, spot scam signals and join only the official channel with verified links.";
      body = `<nav class="crumbs"><a href="/">Home</a> / Guides / Verify a Channel</nav>
<h1>Verify an Official Telegram Channel vs a Copycat</h1>
<p>Copycat channels reuse famous names, logos and even old posts. The @username is the only identifier that cannot be duplicated, so verify it before you trust any announcement, giveaway or support message.</p>
<ol class="steps">
<li>Compare the exact @username character by character \u2014 extra letters, underscores and swapped characters are the usual trick.</li>
<li>Check subscriber count and channel age against the listing; a "official" channel with a few hundred members is a red flag.</li>
<li>Look for a public username and regular posts. Private invite-only "official" channels deserve extra suspicion.</li>
<li>Never share your Telegram login code, seed phrase or password. Real admins never need them.</li>
<li>Treat guaranteed profits, free-money giveaways and account-recovery offers as scam patterns.</li>
</ol>
<h2>Use verified listings</h2>
<p>Example listings with official join links: ${chLink(wg, "Watcher Guru")} and ${chLink(ct, "Cointelegraph")}. Browse from the <a href="/">homepage</a>, or <a href="/submit">submit your own channel</a> so members can verify you the same way.</p>`;
    } else if (slug === "how-to-list-telegram-channel-free") {
      title = "How to List Your Telegram Channel Free | " + siteName;
      description = "List your Telegram channel free in one step: add the bot as admin, pick a category, then add your TGRank profile link to your channel bio.";
      body = `<nav class="crumbs"><a href="/">Home</a> / Guides / List Your Channel</nav>
<h1>How to List Your Telegram Channel Free</h1>
<p>Listing on ${esc(siteName)} is free and automatic \u2014 no form, no review queue. Your channel gets a ranked listing page with subscriber count, category, profile picture and the official join link.</p>
<ol class="steps">
<li>Open your channel, go to <strong>Channel Info \u2192 Administrators \u2192 Add Admin</strong>.</li>
<li>Add <strong>@${esc(bot)}</strong> as an administrator. It only needs permission to read channel info and posts.</li>
<li>Pick your category from the bot message \u2014 adult, gaming, crypto and the other categories each get their own ranked page.</li>
<li>Open your new listing page and copy the <strong>Listed on ${esc(siteName)}</strong> link into your Telegram channel bio and website.</li>
</ol>
<p>Counts, title, description and avatar refresh automatically. Remove the bot from admins and the listing deactivates. Start on the <a href="/submit">submit page</a>, then see where you rank on <a href="/trending">trending</a>. Example listings: ${chLink(wg, "Watcher Guru")} and ${chLink(news[0] ?? null, "top news channels")}.</p>`;
    } else
      return c.notFound();
    const faqs = [
      ["How do I verify a Telegram channel is official?", "Compare the exact @username character by character, check subscriber count and recent posts on its TGRank listing, and run it through the copycat checker before joining."],
      ["Does TGRank sell ranking positions?", "No. Rankings use recorded member counts only, refreshed from Telegram. There are no paid placements and growth is never estimated."],
      ["How do I list my channel free?", "Add @" + bot + " as a channel administrator and pick a category. The listing, sitemap entry and search-engine ping are automatic."]
    ];
    body += `<section class="block faq prose"><h2>Frequently asked questions</h2>${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}<p>Next: <a href="/tools/copycat-checker">copycat checker</a> \xB7 <a href="/reports/trending">trending report</a> \xB7 <a href="/guides">all guides</a></p></section>`;
    return c.html(layout(env, {
      title,
      description,
      path: "/guides/" + slug,
      narrow: true,
      jsonLd: [
        { "@context": "https://schema.org", "@type": "Article", inLanguage: "en", headline: title, description, url: `${origin}/guides/${slug}`, author: { "@type": "Organization", name: siteName, alternateName: "tgrank.xyz", url: `${origin}/` }, publisher: { "@type": "Organization", name: siteName, logo: { "@type": "ImageObject", url: `${origin}/logo.svg` } }, mainEntityOfPage: `${origin}/guides/${slug}` },
        { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: "en", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
        breadcrumbJsonLd(env, [{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }, { name: title.replace(/ \| .*$/, ""), path: "/guides/" + slug }])
      ]
    }, body));
  }, "guidePage");
  app2.get("/guides", (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const body = `<nav class="crumbs"><a href="/">Home</a> / Guides</nav><h1>Telegram Channel Guides</h1><p>Verified channel guides, copycat safety and free listing help.</p><ul><li><a href="/guides/best-crypto-news-telegram-channels">Best Crypto News Telegram Channels</a></li><li><a href="/guides/verify-official-telegram-channel-vs-copycat">Verify Official vs Copycat</a></li><li><a href="/guides/how-to-list-telegram-channel-free">List Your Channel Free</a></li><li><a href="/tools/copycat-checker">Copycat Checker Tool</a></li></ul>`;
    return c.html(layout(env, { title: "Telegram Channel Guides | " + siteName, description: "Guides to find verified Telegram channels, spot copycats and list your channel free on TGRank.", path: "/guides" }, body));
  });
  app2.get("/tools", (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const body = `<nav class="crumbs"><a href="/">Home</a> / Tools</nav><h1>Free Telegram Channel Tools</h1><p>Free tools built on real ${esc(siteName)} directory data \u2014 no signup, no invented stats.</p><section class="block prose"><h2><a href="/tools/copycat-checker">Telegram Copycat &amp; Verified Channel Checker</a></h2><p>Enter a @username to check whether it is listed in ${esc(siteName)}, see similar handles that could be copycats, and run a 4-point scam checklist before joining.</p><h2><a href="/reports/trending">Fastest Growing Channels Report</a></h2><p>Channels ranked by real subscriber growth between recorded snapshots.</p><h2><a href="/guides">Telegram Channel Guides</a></h2><p>Verified-channel guides, copycat safety and free listing help.</p></section>`;
    return c.html(layout(env, { title: "Free Telegram Channel Tools | " + siteName, description: "Free Telegram tools on TGRank: copycat and verified channel checker, fastest growing channels report and channel guides.", path: "/tools", jsonLd: [breadcrumbJsonLd(env, [{ name: "Home", path: "/" }, { name: "Tools", path: "/tools" }])] }, body));
  });
  app2.get("/tools/copycat-checker", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const q = (c.req.query("q") ?? "").replace(/^@/, "").trim().toLowerCase();
    let result = "";
    if (q) {
      const ch = await getChannelBySlug(env.DB, q);
      const similar = await searchChannels(env.DB, q, 6);
      result = ch && ch.status === "active" ? `<p><strong>Verified in ${esc(siteName)}:</strong> <a href="/channel/${esc(ch.slug)}">${esc(ch.title)} @${esc(ch.username ?? ch.slug)}</a> \u2014 ${ch.member_count.toLocaleString("en-US")} members.</p>` : `<p><strong>Not found in ${esc(siteName)}.</strong> Check exact @username before trusting.</p>`;
      if (similar.length)
        result += `<h2>Similar handles</h2><ul>${similar.map((x) => `<li><a href="/channel/${esc(x.slug)}">${esc(x.title)} @${esc(x.username ?? x.slug)}</a></li>`).join("")}</ul>`;
    }
    const body = `<nav class="crumbs"><a href="/">Home</a> / Tools / Copycat Checker</nav><h1>Telegram Copycat & Verified Channel Checker</h1><p>Enter a @username to check if it is verified in ${esc(siteName)}.</p><form method="get"><input name="q" value="${esc(q)}" placeholder="@username" required><button>Check</button></form>${result}<h2>4-point scam checklist</h2><ol><li>Exact @username match</li><li>Subscriber count and age</li><li>Public username, regular posts</li><li>Never share login code or seed phrase</li></ol><p><a href="/guides/verify-official-telegram-channel-vs-copycat">Full copycat guide</a></p>`;
    return c.html(layout(env, { title: "Telegram Copycat Checker | " + siteName, description: "Check if a Telegram @username is verified in TGRank and spot copycat scam channels before joining.", path: "/tools/copycat-checker" }, body));
  });
  app2.get("/guides/:slug", (c) => guidePage(c, c.req.param("slug")));
  app2.get("/submit", (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGRank";
    const bot = env.BOT_USERNAME ?? "Alisaxsbot";
    const body = `
<nav class="crumbs"><a href="/">Home</a> / Submit</nav>
<h1>Submit Your Telegram Channel \u2014 Free, Automatic, 5 Seconds</h1>
<section class="prose">
<p>Listing on ${esc(siteName)} is 100% automatic. There is no form and no manual review queue:</p>
<ol class="steps">
<li>Open your Telegram channel and go to <strong>Channel Info \u2192 Administrators \u2192 Add Admin</strong>.</li>
<li>Search for <strong>@${esc(bot)}</strong> and add it as an administrator (it only needs permission to read channel info and posts).</li>
<li>Done. Within seconds your channel is synced, categorized, given an SEO page at <code>/channel/your-username</code>, added to the sitemap, and pinged to search engines via IndexNow.</li>
</ol>
<p>Your listing stays up to date automatically: subscriber count, title, description and avatar refresh as you post. If you remove @${esc(bot)} from admins, the listing is deactivated automatically.</p>
<p>After listing, open your channel page and copy the <strong>Listed on ${esc(siteName)}</strong> link or badge into your Telegram channel bio and website, so members can verify your official @username. Full steps: <a href="/guides/how-to-list-telegram-channel-free">how to list your Telegram channel free</a>.</p>
<p><a class="btn" href="https://t.me/${esc(bot)}" rel="noopener">Open @${esc(bot)} on Telegram</a></p>
</section>`;
    return c.html(
      layout(
        env,
        {
          title: `Submit Your Telegram Channel Free | ${siteName}`,
          description: `Add @${bot} as an admin and your Telegram channel is listed on ${siteName} automatically in 5 seconds \u2014 free SEO page, sitemap and IndexNow ping included.`,
          path: "/submit"
        },
        body
      )
    );
  });
  const staticPages = {
    "/about": {
      title: "About",
      description: "About TGRank, the automatic Telegram channels directory.",
      body: (env) => `<h1>About ${esc(env.SITE_NAME ?? "TGRank")}</h1><section class="prose">
<p>${esc(env.SITE_NAME ?? "TGRank")} is an automatic directory of Telegram channels. When a channel owner adds @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} as an administrator, the channel is indexed instantly \u2014 title, description, avatar, subscriber count and category \u2014 and published as a search-engine-friendly page with an official join link.</p>
<p>Our goal is simple: help people discover active, verified Telegram channels, and help channel owners get discovered on Google and other search engines without paying for listings.</p>
<h2>Ranking Methodology &amp; Verification Policy</h2>
<p>Rankings are computed from directory data only \u2014 there are no paid placements. The homepage and <a href="/trending">trending list</a> sort active channels by member count, highest first; join clicks break ties. Each channel page also shows its rank inside its own category, computed the same way against the other active channels in that category.</p>
<p>Member counts come from Telegram when a channel is indexed and are refreshed automatically over time. When at least two recorded member-count snapshots exist for a channel, its page shows the growth between the two most recent snapshots; with fewer than two snapshots, no growth figure is shown rather than estimated.</p>
<p>Categories are assigned automatically from the channel title and description, and the admin who adds the bot can correct the category with one tap. <a href="/new">Recently added channels</a> are ordered by the date they were first indexed. Adult (18+) channels are labelled and indexed like every other category, and their posts are never shown on this site.</p>
<p>Every active channel gets its own page, and those pages are listed in our <a href="/sitemap-main.xml">sitemap</a> with the date the listing last changed, so search engines can crawl new and updated channels promptly. If a channel removes the bot from its administrators, the listing is deactivated and drops out of the rankings and sitemap automatically.</p></section>`
    },
    "/privacy-policy": {
      title: "Privacy Policy",
      description: "Privacy policy for the TGRank Telegram channels directory.",
      body: (env) => `<h1>Privacy Policy</h1><section class="prose">
<p>${esc(env.SITE_NAME ?? "TGRank")} stores only public Telegram channel metadata (title, username, description, avatar, subscriber count) provided by the Telegram Bot API when @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} is added as a channel administrator, plus anonymous join-click counts.</p>
<p>We do not collect visitor accounts, passwords or payment data. Standard server logs may include IP addresses for security and abuse prevention. Channel owners can remove their listing at any time by removing the bot from channel administrators, which deactivates the listing automatically.</p></section>`
    },
    "/terms": {
      title: "Terms of Service",
      description: "Terms of service for the TGRank Telegram channels directory.",
      body: (env) => `<h1>Terms of Service</h1><section class="prose">
<p>By using ${esc(env.SITE_NAME ?? "TGRank")} you agree to use the directory lawfully. Channel listings are provided \u201Cas is\u201D from public Telegram metadata; we do not endorse listed channels and are not responsible for their content.</p>
<p>Listings that violate applicable law or Telegram's Terms of Service may be removed without notice. ${esc(env.SITE_NAME ?? "TGRank")} is not affiliated with Telegram Messenger LLP.</p></section>`
    },
    "/dmca": {
      title: "DMCA",
      description: "DMCA and content removal policy for TGRank.",
      body: (env) => `<h1>DMCA & Content Removal</h1><section class="prose">
<p>${esc(env.SITE_NAME ?? "TGRank")} indexes only public channel metadata (title, description, avatar) and links to channels hosted on Telegram; we do not host channel content.</p>
<p>If you are a rights holder or channel owner and want a listing removed, the fastest way is to remove @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} from the channel's administrators \u2014 the listing deactivates automatically. For other requests, contact us via the <a href="/contact">contact page</a> with the listing URL and proof of ownership.</p></section>`
    },
    "/contact": {
      title: "Contact",
      description: "Contact the TGRank team.",
      body: (env) => `<h1>Contact</h1><section class="prose">
<p>The fastest way to reach us is on Telegram: message <a href="https://t.me/${esc(env.BOT_USERNAME ?? "Alisaxsbot")}">@${esc(env.BOT_USERNAME ?? "Alisaxsbot")}</a>.</p>
<p>Channel owners: to add, update or remove a listing, simply add or remove the bot as a channel administrator \u2014 everything else is automatic. See the <a href="/submit">submit guide</a>.</p></section>`
    }
  };
  for (const [path, page] of Object.entries(staticPages)) {
    app2.get(
      path,
      (c) => c.html(
        layout(
          c.env,
          {
            title: `${page.title} | ${c.env.SITE_NAME ?? "TGRank"}`,
            description: page.description,
            path
          },
          page.body(c.env)
        )
      )
    );
  }
  const avatarCacheHeaders = /* @__PURE__ */ __name((_nsfw) => ({
    "cache-control": "public, max-age=604800, s-maxage=604800, immutable"
  }), "avatarCacheHeaders");
  const fallbackSvg = /* @__PURE__ */ __name((initial, _nsfw = false) => new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" rx="80" fill="#229ED9"/><text x="50%" y="54%" font-family="system-ui,sans-serif" font-size="72" font-weight="700" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${esc(initial)}</text></svg>`,
    // Short cache only: a monogram must never stick for 7 days after the
    // real photo becomes reachable (adult blank-avatar bug, 2026-12-30).
    { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=300, s-maxage=300" } }
  ), "fallbackSvg");
  const cachePut = /* @__PURE__ */ __name(async (c, response) => {
    try {
      const cache = globalThis.caches?.default;
      if (cache)
        await cache.put(c.req.raw, response.clone());
    } catch {
    }
  }, "cachePut");
  const cacheMatch = /* @__PURE__ */ __name(async (c) => {
    try {
      const cache = globalThis.caches?.default;
      return cache ? await cache.match(c.req.raw) ?? null : null;
    } catch {
      return null;
    }
  }, "cacheMatch");
  const serveAvatarBytes = /* @__PURE__ */ __name(async (c, upstream, nsfw) => {
    const type = upstream.headers.get("content-type") ?? "";
    if (!type.startsWith("image/"))
      throw new Error(`avatar upstream not image: ${type}`);
    const body = await upstream.arrayBuffer();
    if (body.byteLength === 0)
      throw new Error("avatar upstream empty");
    const res = new Response(body, {
      headers: { "content-type": upstream.headers.get("content-type") ?? "image/jpeg", ...avatarCacheHeaders(nsfw) }
    });
    await cachePut(c, res);
    return res;
  }, "serveAvatarBytes");
  const avatarByFileId = /* @__PURE__ */ __name(async (c, fileId, nsfw) => {
    if (fileId.startsWith("fallback-")) {
      return fallbackSvg(fileId.replace("fallback-", "").replace(/\.svg$/, "").slice(0, 2).toUpperCase() || "T", nsfw);
    }
    const hit = await cacheMatch(c);
    if (hit)
      return hit;
    try {
      const client = clientFor(c.env);
      const { file_path } = await client.getFile(fileId);
      const upstream = await fetchFn(`https://api.telegram.org/file/bot${c.env.BOT_TOKEN ?? ""}/${file_path}`);
      if (!upstream.ok || !upstream.body)
        throw new Error("avatar fetch failed");
      return await serveAvatarBytes(c, upstream, nsfw);
    } catch {
      return fallbackSvg("T", nsfw);
    }
  }, "avatarByFileId");
  const avatarByUsername = /* @__PURE__ */ __name(async (c, raw2, nsfw) => {
    const username = decodeURIComponent(raw2).replace(/\.jpg$/, "");
    if (!/^[A-Za-z0-9_]{3,64}$/.test(username))
      return fallbackSvg("T");
    const hit = await cacheMatch(c);
    if (hit)
      return hit;
    try {
      const client = clientFor(c.env);
      const chat = await client.getChat(`@${username}`);
      const fileId = chat.photo?.big_file_id ?? chat.photo?.small_file_id;
      if (fileId) {
        const { file_path } = await client.getFile(fileId);
        const upstream = await fetchFn(`https://api.telegram.org/file/bot${c.env.BOT_TOKEN ?? ""}/${file_path}`);
        if (upstream.ok && upstream.body)
          return await serveAvatarBytes(c, upstream, nsfw);
      }
    } catch {
    }
    for (const pageUrl of [`https://t.me/${username}`, `https://t.me/s/${username}`]) {
      try {
        const page = await fetchFn(pageUrl, {
          headers: { "user-agent": "Mozilla/5.0 (compatible; TGRankBot/1.0; +https://tgrank.xyz)", accept: "text/html" }
        });
        if (!page.ok)
          continue;
        const html = await page.text();
        const m = html.match(/<meta property="og:image" content="([^"]+)"/) ?? html.match(/<meta content="([^"]+)" property="og:image"/) ?? html.match(/class="tgme_page_photo_image"[^>]*src="([^"]+)"/) ?? html.match(/<img[^>]*class="[^"]*tgme_page_photo_image[^"]*"[^>]*src="([^"]+)"/);
        const imgUrl = m?.[1]?.replace(/&amp;/g, "&");
        if (imgUrl?.startsWith("https://") && !imgUrl.includes("telegram.org/img/")) {
          const upstream = await fetchFn(imgUrl);
          if (upstream.ok && upstream.body)
            return await serveAvatarBytes(c, upstream, nsfw);
        }
      } catch {
      }
    }
    return fallbackSvg(username.slice(0, 1).toUpperCase(), nsfw);
  }, "avatarByUsername");
  app2.get("/media/avatar/:fileId", (c) => avatarByFileId(c, decodeURIComponent(c.req.param("fileId")), false));
  app2.get("/media/avatar-nsfw/:fileId", (c) => avatarByFileId(c, decodeURIComponent(c.req.param("fileId")), true));
  app2.get("/media/avatar-user/:username", (c) => avatarByUsername(c, c.req.param("username"), false));
  app2.get("/media/avatar-nsfw-user/:username", (c) => avatarByUsername(c, c.req.param("username"), true));
  const xml = /* @__PURE__ */ __name((body, contentType = "application/xml; charset=utf-8") => new Response(body, { headers: { "content-type": contentType, "cache-control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400, stale-if-error=86400" } }), "xml");
  const lastmod = /* @__PURE__ */ __name((iso) => iso ? `<lastmod>${esc(iso)}</lastmod>` : "", "lastmod");
  const XHTML_NS = "http://www.w3.org/1999/xhtml";
  const urlEntry = /* @__PURE__ */ __name((origin, path, lm, alternates) => `<url><loc>${origin}${path}</loc>${lastmod(lm)}${(alternates ?? []).map((a) => `<xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${origin}${a.path}"/>`).join("")}</url>`, "urlEntry");
  const localizedSitemapUrls = /* @__PURE__ */ __name((origin, counts, lms) => LOCALIZED_CATEGORY_SLUGS.filter((slug) => (counts.get(slug) ?? 0) >= SITEMAP_MIN_CHANNELS).flatMap((slug) => LOCALES.map((l) => urlEntry(origin, localizedPath(l.code, slug), lms.get(slug), categoryAlternates(slug)))), "localizedSitemapUrls");
  const flatSitemap = /* @__PURE__ */ __name(async (c) => {
    const origin = siteOrigin(c.env);
    const [rows, counts, catLm, countryCounts2, countryLm, tagStats, maxUpdated] = await Promise.all([
      sitemapChannels(c.env.DB, 45e3, 0),
      categoryCounts(c.env.DB),
      categoryLastmods(c.env.DB),
      countryCounts(c.env.DB),
      countryLastmods(c.env.DB),
      tagSitemapStats(c.env.DB),
      maxChannelUpdatedAt(c.env.DB)
    ]);
    const urls = [
      ...["/", "/trending", "/new", "/reports/trending", "/html-sitemap", "/guides", "/tools", "/tools/copycat-checker", ...GUIDE_PATHS].map((p) => `<url><loc>${origin}${p}</loc>${lastmod(maxUpdated)}</url>`),
      ...CATEGORIES.filter((cat) => (counts.get(cat.slug) ?? 0) >= SITEMAP_MIN_CHANNELS).map((cat) => urlEntry(
        origin,
        `/category/${cat.slug}`,
        catLm.get(cat.slug),
        isLocalizedCategory(cat.slug) ? categoryAlternates(cat.slug) : void 0
      )),
      ...LOCALES.map((l) => urlEntry(origin, `/${l.code}`, maxUpdated, hubAlternates())),
      ...localizedSitemapUrls(origin, counts, catLm),
      ...(counts.get("adult") ?? 0) >= SITEMAP_MIN_CHANNELS ? ADULT_SUBCATEGORIES.map((s) => `<url><loc>${origin}/category/adult/${s.slug}</loc>${lastmod(catLm.get("adult"))}</url>`) : [],
      ...Object.keys(COUNTRIES).filter((code) => (countryCounts2.get(code) ?? 0) >= SITEMAP_MIN_CHANNELS).map((code) => `<url><loc>${origin}/country/${code}</loc>${lastmod(countryLm.get(code))}</url>`),
      ...[...tagStats.entries()].filter(([, st]) => st.count >= 10).sort(([a], [b]) => a.localeCompare(b)).map(([t, st]) => `<url><loc>${origin}/tag/${esc(t)}</loc>${lastmod(st.lastmod)}</url>`),
      ...rows.map((r) => `<url><loc>${origin}/channel/${esc(r.slug)}</loc>${lastmod(r.updated_at)}</url>`)
    ];
    return xml(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="${XHTML_NS}">
${urls.join("\n")}
</urlset>`);
  }, "flatSitemap");
  app2.get("/sitemap.xml", (c) => c.redirect("/sitemap-main.xml", 301));
  app2.get("/sitemap-main.xml", flatSitemap);
  app2.get("/sitemap-static.xml", async (c) => {
    const origin = siteOrigin(c.env);
    const dynamicPaths = ["/", "/trending", "/new", "/reports/trending"];
    const staticPaths = ["/submit", "/about", "/privacy-policy", "/terms", "/dmca", "/contact", "/html-sitemap"];
    const maxUpdated = await maxChannelUpdatedAt(c.env.DB);
    const urls = [
      ...dynamicPaths.map(
        (p) => `<url><loc>${origin}${p}</loc>${lastmod(maxUpdated)}</url>`
      ),
      ...staticPaths.map((p) => `<url><loc>${origin}${p}</loc></url>`)
    ];
    return xml(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`
    );
  });
  app2.get("/sitemap-categories.xml", async (c) => {
    const origin = siteOrigin(c.env);
    const [counts, lastmods] = await Promise.all([
      categoryCounts(c.env.DB),
      categoryLastmods(c.env.DB)
    ]);
    const cats = CATEGORIES.filter((cat) => (counts.get(cat.slug) ?? 0) >= SITEMAP_MIN_CHANNELS);
    const subUrls = cats.some((cat) => cat.slug === "adult") ? ADULT_SUBCATEGORIES.map((s) => `<url><loc>${origin}/category/adult/${s.slug}</loc>${lastmod(lastmods.get("adult"))}</url>`) : [];
    return xml(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="${XHTML_NS}">
${[...cats.map(
        (cat) => urlEntry(
          origin,
          `/category/${cat.slug}`,
          lastmods.get(cat.slug),
          isLocalizedCategory(cat.slug) ? categoryAlternates(cat.slug) : void 0
        )
      ), ...subUrls, ...localizedSitemapUrls(origin, counts, lastmods)].join("\n")}
</urlset>`
    );
  });
  app2.get("/sitemap-tags.xml", async (c) => {
    const origin = siteOrigin(c.env);
    const stats = await tagSitemapStats(c.env.DB);
    const tags = [...stats.entries()].filter(([, s]) => s.count >= 10).map(([t]) => t).sort();
    return xml(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${tags.map((t) => `<url><loc>${origin}/tag/${esc(t)}</loc>${lastmod(stats.get(t)?.lastmod)}</url>`).join("\n")}
</urlset>`
    );
  });
  app2.get("/sitemap-countries.xml", async (c) => {
    const origin = siteOrigin(c.env);
    const [counts, lastmods] = await Promise.all([
      countryCounts(c.env.DB),
      countryLastmods(c.env.DB)
    ]);
    const codes = Object.keys(COUNTRIES).filter((code) => (counts.get(code) ?? 0) >= SITEMAP_MIN_CHANNELS);
    return xml(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${codes.map((code) => `<url><loc>${origin}/country/${code}</loc>${lastmod(lastmods.get(code))}</url>`).join("\n")}
</urlset>`
    );
  });
  app2.get("/:file{sitemap-channels-[0-9]+\\.xml}", async (c) => {
    const origin = siteOrigin(c.env);
    const page = Math.max(1, Number(c.req.param("file").replace(/[^0-9]/g, "")) || 1);
    const rows = await sitemapChannels(c.env.DB, SITEMAP_PAGE_SIZE, (page - 1) * SITEMAP_PAGE_SIZE);
    return xml(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.map((r) => `<url><loc>${origin}/channel/${esc(r.slug)}</loc><lastmod>${esc(r.updated_at)}</lastmod></url>`).join("\n")}
</urlset>`
    );
  });
  app2.get("/robots.txt", (c) => {
    const origin = siteOrigin(c.env);
    return new Response(
      [
        "User-agent: *",
        "Allow: /",
        "Allow: /channel/",
        "Allow: /category/",
        "Allow: /tag/",
        "Allow: /trending",
        "Allow: /new",
        "Allow: /country/",
        "Allow: /feed",
        "Allow: /reports/",
        "Allow: /html-sitemap",
        "Allow: /guides/",
        "Allow: /tools/",
        ...LOCALES.map((l) => `Allow: /${l.code}/`),
        "Disallow: /api/",
        "Disallow: /search?",
        "Disallow: /go/",
        "",
        `Sitemap: ${origin}/sitemap-main.xml`,
        `Sitemap: ${origin}/rss.xml`,
        ""
      ].join("\n"),
      { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400, stale-if-error=86400" } }
    );
  });
  app2.get("/rss.xml", async (c) => {
    const env = c.env;
    const origin = siteOrigin(env);
    const siteName = env.SITE_NAME ?? "TGRank";
    const channels = await listNewest(env.DB, 100);
    const guideItems = GUIDE_PATHS.map((g) => `<item><title>${esc(g.split("/").pop().replace(/-/g, " "))} \u2014 ${esc(siteName)} Guide</title><link>${origin}${g}</link><guid isPermaLink="true">${origin}${g}</guid><description>Verified Telegram channel guide on ${esc(siteName)}.</description></item>`).join("\n");
    const items = guideItems + channels.map(
      (ch) => `<item>
<title>${esc(ch.title)}${ch.username ? ` (@${esc(ch.username)})` : ""} \u2014 Telegram Channel</title>
<link>${origin}/channel/${esc(ch.slug)}</link>
<guid isPermaLink="true">${origin}/channel/${esc(ch.slug)}</guid>
<pubDate>${new Date(ch.created_at).toUTCString()}</pubDate>
<description>${esc(ch.description || `${formatCount(ch.member_count)} subscribers \xB7 ${categoryBySlug(ch.category).name}`)}</description>
<category>${esc(categoryBySlug(ch.category).name)}</category>
</item>`
    ).join("\n");
    const lastBuildDate = channels.length ? `<lastBuildDate>${new Date(channels[0].created_at).toUTCString()}</lastBuildDate>
` : "";
    return xml(
      `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(siteName)} \u2014 New Telegram Channels</title>
<link>${origin}/</link>
<description>Latest Telegram channels indexed automatically by @${esc(env.BOT_USERNAME ?? "Alisaxsbot")}</description>
<language>en-us</language>
${lastBuildDate}<atom:link href="${origin}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
</channel>
</rss>`,
      "application/rss+xml; charset=utf-8"
    );
  });
  app2.get("/llms.txt", (c) => {
    const env = c.env;
    const origin = siteOrigin(env);
    const siteName = env.SITE_NAME ?? "TGRank";
    const bot = env.BOT_USERNAME ?? "Alisaxsbot";
    const lines = [
      `# ${siteName}`,
      "",
      `> ${siteName} is an automatic directory of Telegram channels. Channels are indexed when @${bot} is added as a channel administrator; each listing shows the channel description, subscriber count, category, growth stats and the official Telegram join link.`,
      "",
      "## Key pages",
      "",
      `- [Home](${origin}/): Top Telegram channels ranked by member count`,
      `- [Trending](${origin}/trending): Most-subscribed Telegram channels`,
      `- [New channels](${origin}/new): Most recently indexed Telegram channels`,
      `- [Trending report](${origin}/reports/trending): Fastest growing Telegram channels from recorded subscriber snapshots`,
      `- [Latest posts](${origin}/feed): Recent posts from indexed non-adult channels`,
      `- [Submit a channel](${origin}/submit): Add @${bot} as a channel admin to list a channel free`,
      `- [About](${origin}/about): How ${siteName} indexes and ranks channels`,
      `- [HTML sitemap](${origin}/html-sitemap): All categories, countries and top channels`,
      `- [Guides](${origin}/guides)`,
      `- [Tools](${origin}/tools)`,
      `- [Copycat Checker](${origin}/tools/copycat-checker)`,
      ...GUIDE_PATHS.map((g) => `- [Guide](${origin}${g})`),
      "",
      "## Categories",
      "",
      ...CATEGORIES.map(
        (cat) => `- [${cat.name} Telegram Channels](${origin}/category/${cat.slug})`
      ),
      ...ADULT_SUBCATEGORIES.map(
        (s) => `- [Best ${s.name} Telegram Channels](${origin}/category/adult/${s.slug})`
      ),
      "",
      "## Languages",
      "",
      ...LOCALES.flatMap((l) => [
        `- [${l.hubTitle}](${origin}/${l.code})`,
        ...LOCALIZED_CATEGORY_SLUGS.map((slug) => `- [${LOCALIZED_COPY[l.code][slug].title.replace(/ \| TGRank$/, "")}](${origin}${localizedPath(l.code, slug)})`)
      ]),
      "",
      "## Feeds and sitemaps",
      "",
      `- [Sitemap](${origin}/sitemap-main.xml)`,
      `- [RSS](${origin}/rss.xml): Newly indexed channels`,
      "",
      "## Bot",
      "",
      `- Telegram bot: [@${bot}](https://t.me/${bot}) \u2014 add it as a channel administrator to index a channel automatically`,
      ""
    ];
    return new Response(lines.join("\n"), {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300" }
    });
  });
  app2.get("/:file{.+\\.txt}", (c) => {
    const file = c.req.param("file");
    const key = c.env.INDEXNOW_KEY;
    if (key && file === `${key}.txt`) {
      return new Response(key, { headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    return c.notFound();
  });
  const adminAuth = /* @__PURE__ */ __name((c) => {
    const secret = c.env.TELEGRAM_WEBHOOK_SECRET;
    if (!secret)
      return c.json({ ok: false, error: "admin secret not configured" }, 503);
    if (c.req.header("x-admin-secret") !== secret) {
      return c.json({ ok: false, error: "unauthorized" }, 401);
    }
    if (!c.env.BOT_TOKEN)
      return c.json({ ok: false, error: "bot token not configured" }, 503);
    return null;
  }, "adminAuth");
  app2.get("/api/admin/webhook-info", async (c) => {
    const denied = adminAuth(c);
    if (denied)
      return denied;
    try {
      const webhook = await getWebhookInfoSanitized(c.env.BOT_TOKEN, fetchFn);
      return c.json({ ok: true, webhook });
    } catch (err) {
      return c.json(
        { ok: false, error: err instanceof Error ? err.message : "getWebhookInfo failed" },
        502
      );
    }
  });
  app2.post("/api/admin/setup-webhook", async (c) => {
    const denied = adminAuth(c);
    if (denied)
      return denied;
    try {
      const { before, after, verified } = await setupWebhook(
        c.env.BOT_TOKEN,
        "https://tgrank.xyz/api/telegram/webhook",
        c.env.TELEGRAM_WEBHOOK_SECRET,
        fetchFn
      );
      return c.json({ ok: true, changed: true, forced: true, before, after, verified });
    } catch (err) {
      return c.json(
        { ok: false, error: err instanceof Error ? err.message : "setup-webhook failed" },
        502
      );
    }
  });
  app2.get("/api/admin/setup-webhook", async (c) => {
    if (!c.env.BOT_TOKEN || !c.env.TELEGRAM_WEBHOOK_SECRET) {
      return c.json({ ok: false, error: "bot not configured" }, 503);
    }
    const forceParam = c.req.query("force");
    const force = forceParam === "1" || forceParam === "true";
    try {
      const { changed, verified, forced, reason, after } = await ensureWebhook(
        c.env.BOT_TOKEN,
        "https://tgrank.xyz/api/telegram/webhook",
        c.env.TELEGRAM_WEBHOOK_SECRET,
        fetchFn,
        { force }
      );
      return c.json({ ok: true, changed, verified, forced, reason, webhook: after });
    } catch (err) {
      return c.json(
        { ok: false, error: err instanceof Error ? err.message : "setup-webhook failed" },
        502
      );
    }
  });
  app2.post("/api/admin/seed", async (c) => {
    const env = c.env;
    const secret = env.TELEGRAM_WEBHOOK_SECRET;
    if (!secret)
      return c.json({ ok: false, error: "admin secret not configured" }, 503);
    if (c.req.header("x-admin-secret") !== secret) {
      return c.json({ ok: false, error: "unauthorized" }, 401);
    }
    let body;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ ok: false, error: "invalid json" }, 400);
    }
    if (!Array.isArray(body))
      return c.json({ ok: false, error: "body must be a JSON array" }, 400);
    if (body.length > 500)
      return c.json({ ok: false, error: "max 500 channels per request" }, 400);
    const nowIso = now().toISOString();
    let skipped = 0;
    const inputs = [];
    for (let i = 0; i < body.length; i++) {
      const item = body[i];
      const username = typeof item?.username === "string" ? item.username.replace(/^@/, "").trim() : "";
      const title = typeof item?.title === "string" ? item.title.trim() : "";
      const description = typeof item?.description === "string" ? item.description : "";
      const memberCount = item?.member_count;
      if (
        // 3-32: real legacy channels have short usernames (dogs, gram, tech).
        !/^[A-Za-z0-9_]{3,32}$/.test(username) || !title || typeof memberCount !== "number" || !Number.isFinite(memberCount) || memberCount < 0
      ) {
        skipped++;
        continue;
      }
      const rawCategory = typeof item?.category === "string" ? item.category : "";
      const category = CATEGORIES.some((x) => x.slug === rawCategory) ? rawCategory : categorize(title, username, description);
      inputs.push({
        username,
        title,
        description,
        member_count: Math.floor(memberCount),
        category,
        tags: extractKeywords(title, username, description, category),
        // Undefined when absent/invalid: insert defaults to "en", update
        // keeps the row's existing lang instead of clobbering it.
        lang: typeof item?.lang === "string" && /^[a-z]{2}(-[A-Za-z]{2})?$/.test(item.lang) ? item.lang.toLowerCase() : void 0,
        country_code: typeof item?.country_code === "string" && /^[A-Za-z]{2}$/.test(item.country_code) ? item.country_code.toLowerCase() : null
      });
    }
    const { inserted, updated } = await seedChannelsBatch(env.DB, inputs, nowIso);
    return c.json({ ok: true, inserted, updated, skipped, total: inserted + updated });
  });
  const adminSecretAuth = /* @__PURE__ */ __name((c) => {
    const secret = c.env.TELEGRAM_WEBHOOK_SECRET;
    if (!secret)
      return c.json({ ok: false, error: "admin secret not configured" }, 503);
    if (c.req.header("x-admin-secret") !== secret) {
      return c.json({ ok: false, error: "unauthorized" }, 401);
    }
    return null;
  }, "adminSecretAuth");
  app2.get("/api/admin/channels", async (c) => {
    const denied = adminSecretAuth(c);
    if (denied)
      return denied;
    const channels = await listAdminChannels(c.env.DB);
    return c.json({ ok: true, count: channels.length, channels });
  });
  app2.post("/api/admin/remove", async (c) => {
    const denied = adminSecretAuth(c);
    if (denied)
      return denied;
    let body;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ ok: false, error: "invalid json" }, 400);
    }
    const usernames = body?.usernames;
    if (!Array.isArray(usernames) || usernames.some((u) => typeof u !== "string")) {
      return c.json({ ok: false, error: "body must be {usernames: string[]}" }, 400);
    }
    if (usernames.length > 500)
      return c.json({ ok: false, error: "max 500 usernames per request" }, 400);
    const cleaned = [...new Set(usernames.map((u) => u.replace(/^@/, "").trim()).filter(Boolean))];
    const { removed, not_found, posts_deleted } = await removeChannelsByUsernames(
      c.env.DB,
      cleaned,
      now().toISOString()
    );
    return c.json({ ok: true, removed_count: removed.length, removed, not_found, posts_deleted });
  });
  const tursoDestFrom = /* @__PURE__ */ __name((c, body) => {
    const rawUrl = typeof body.turso_url === "string" && body.turso_url.trim() ? body.turso_url : c.env.TURSO_DATABASE_URL ?? "";
    const token = typeof body.turso_token === "string" && body.turso_token.trim() ? body.turso_token.trim() : c.env.TURSO_AUTH_TOKEN?.trim() ?? "";
    if (!rawUrl.trim() || !token) {
      return { error: c.json({ ok: false, error: "turso_url and turso_token required (body or TURSO_* env)" }, 400) };
    }
    const url = normalizeTursoUrl(rawUrl);
    if (!url) {
      return { error: c.json({ ok: false, error: "turso_url must be a https://*.turso.io (or libsql://*.turso.io) URL" }, 400) };
    }
    return { dest: createTursoDb(url, token, fetchFn) };
  }, "tursoDestFrom");
  app2.post("/api/admin/migrate-to-turso", async (c) => {
    const denied = adminSecretAuth(c);
    if (denied)
      return denied;
    const source = c.env.D1_ORIGINAL;
    if (!source || typeof source.prepare !== "function") {
      return c.json({ ok: false, error: "no D1 source binding (already on Turso-only runtime)" }, 503);
    }
    let body = {};
    const text = await c.req.text();
    if (text.trim()) {
      try {
        body = JSON.parse(text);
      } catch {
        return c.json({ ok: false, error: "invalid json" }, 400);
      }
    }
    const built = tursoDestFrom(c, body);
    if ("error" in built)
      return built.error;
    try {
      const result = await migrateD1ToTurso(source, built.dest, { wipe: body.wipe === true });
      return c.json(result, result.ok ? 200 : 502);
    } catch (err) {
      const token = typeof body.turso_token === "string" ? body.turso_token : "";
      let message = err instanceof Error ? err.message : "migration failed";
      if (token)
        message = message.split(token).join("[redacted]");
      return c.json({ ok: false, error: message.slice(0, 300) }, 502);
    }
  });
  app2.get("/api/admin/migrate-to-turso/status", async (c) => {
    const denied = adminSecretAuth(c);
    if (denied)
      return denied;
    const source = c.env.D1_ORIGINAL;
    const built = tursoDestFrom(c, {});
    return c.json({
      ok: true,
      backend: c.env.TURSO_DATABASE_URL && c.env.TURSO_AUTH_TOKEN ? "turso" : "d1",
      turso_configured: !("error" in built),
      source_counts: source && typeof source.prepare === "function" ? await tableCounts(source) : null,
      dest_counts: "error" in built ? null : await tableCounts(built.dest)
    });
  });
  app2.get("/api/telegram/webhook", (c) => c.json({ ok: true, service: "tgrank-bot-webhook" }));
  app2.post("/api/telegram/webhook", async (c) => {
    const env = c.env;
    const secret = env.TELEGRAM_WEBHOOK_SECRET;
    if (secret && c.req.header("x-telegram-bot-api-secret-token") !== secret) {
      return c.json({ ok: false, error: "unauthorized" }, 401);
    }
    const rawBody = await c.req.text();
    let update;
    try {
      update = JSON.parse(rawBody);
    } catch {
      return c.json({ ok: false, error: "invalid json" }, 400);
    }
    const jobs = [];
    const pUrl = parceriaUrl(env);
    const forwarded = Boolean(pUrl) && !isWorkerHandledUpdate(update, env.BOT_USERNAME ?? "Alisaxsbot");
    if (forwarded && pUrl) {
      jobs.push(forwardUpdateToParceria(pUrl, rawBody, fetchFn, env.BOT_TOKEN));
    }
    let action = "queued";
    const processUpdate = (async () => {
      try {
        const result = await handleUpdate(env, clientFor(env), update, now(), fetchFn);
        action = result.action;
      } catch (err) {
        console.error("webhook handler error", err);
        action = "error-logged";
      }
    })();
    jobs.push(processUpdate);
    let executionCtx;
    try {
      executionCtx = c.executionCtx;
    } catch {
      executionCtx = void 0;
    }
    if (executionCtx) {
      executionCtx.waitUntil(Promise.allSettled(jobs));
      return c.json({ ok: true, action: "queued", forwarded });
    }
    await Promise.allSettled(jobs);
    return c.json({ ok: true, action, forwarded });
  });
  app2.notFound(
    (c) => c.html(
      layout(
        c.env,
        {
          title: `Page Not Found | ${c.env.SITE_NAME ?? "TGRank"}`,
          description: "This page or channel was not found. Browse trending Telegram channels instead.",
          path: new URL(c.req.url).pathname,
          noindex: true
        },
        `<nav class="crumbs"><a href="/">Home</a> / Not Found</nav>
<h1>404 \u2014 Page Not Found</h1>
<section class="prose"><p>This channel or page does not exist, or the channel was deactivated after its admin removed the bot.</p>
<form class="search" action="/search" method="get" role="search">
<input type="search" name="q" placeholder="Search channels, @username, keywords\u2026" aria-label="Search Telegram channels">
<button class="btn" type="submit">Search</button>
</form>
<p>Or browse <a href="/trending">trending channels</a>, <a href="/new">new channels</a>, the <a href="/html-sitemap">HTML sitemap</a>, or <a href="/submit">submit your channel</a> for free.</p></section>
${categoryPills()}`
      ),
      404
    )
  );
  return app2;
}
__name(createApp, "createApp");

// src/cron.ts
var CRON_BATCH_LIMIT = 30;
var POST_SYNC_BATCH_LIMIT = 8;
async function refreshMemberCounts(env, client, now = /* @__PURE__ */ new Date(), limit = CRON_BATCH_LIMIT) {
  const queue = await listChannelsForRefresh(env.DB, limit);
  const nowIso = now.toISOString();
  let updated = 0;
  let failed = 0;
  for (const channel of queue) {
    try {
      const count = await client.getChatMemberCount(`@${channel.username}`);
      await recordMemberCount(env.DB, channel, count, nowIso);
      updated++;
    } catch (err) {
      failed++;
      console.error(`cron refresh failed for @${channel.username}`, err);
      await touchRefreshAttempt(env.DB, channel.id, nowIso).catch(() => void 0);
    }
  }
  return { checked: queue.length, updated, failed };
}
__name(refreshMemberCounts, "refreshMemberCounts");
async function syncChannelPosts(env, fetchFn, now = /* @__PURE__ */ new Date(), limit = POST_SYNC_BATCH_LIMIT) {
  const queue = await listChannelsForPostSync(env.DB, limit);
  const nowIso = now.toISOString();
  let synced = 0;
  let posts = 0;
  let failed = 0;
  for (const channel of queue) {
    try {
      const res = await fetchFn(`https://t.me/s/${encodeURIComponent(channel.username ?? "")}`, {
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; TGRankBot/1.0; +https://tgrank.xyz)",
          accept: "text/html"
        }
      });
      if (!res.ok)
        throw new Error(`t.me/s HTTP ${res.status}`);
      const parsed = parseTmePreview(await res.text(), channel.username ?? "");
      for (const post of parsed) {
        await upsertPost(env.DB, {
          channel_id: channel.id,
          slug: channel.slug,
          tg_msg_id: post.tg_msg_id,
          excerpt: post.excerpt,
          views: post.views,
          published_at: post.published_at
        });
        posts++;
      }
      await prunePosts(env.DB, channel.id, POSTS_PER_CHANNEL_KEEP);
      synced++;
    } catch (err) {
      failed++;
      console.error(`cron post sync failed for @${channel.username}`, err);
    } finally {
      await touchPostsSynced(env.DB, channel.id, nowIso).catch(() => void 0);
    }
  }
  return { checked: queue.length, synced, posts, failed };
}
__name(syncChannelPosts, "syncChannelPosts");
function createScheduledHandler(deps = {}) {
  return async (event, env, _ctx) => {
    env = resolveEnv(env);
    const now = deps.now?.() ?? /* @__PURE__ */ new Date();
    const fetchFn = deps.fetchFn ?? fetch;
    let webhook = { skipped: "BOT_TOKEN/secret not set" };
    if (env.BOT_TOKEN && env.TELEGRAM_WEBHOOK_SECRET) {
      try {
        const r = await ensureWebhook(
          env.BOT_TOKEN,
          `${siteOrigin(env)}/api/telegram/webhook`,
          env.TELEGRAM_WEBHOOK_SECRET,
          fetchFn
        );
        webhook = { changed: r.changed, verified: r.verified, forced: r.forced, reason: r.reason };
        if (r.changed)
          console.log(`cron webhook healed back to Worker (reason=${r.reason})`);
      } catch (err) {
        webhook = { skipped: `ensure failed: ${err instanceof Error ? err.message : String(err)}` };
        console.error("cron webhook ensure failed", err);
      }
    }
    const posts = await syncChannelPosts(env, fetchFn, now);
    console.log(
      `cron post sync done: checked=${posts.checked} synced=${posts.synced} posts=${posts.posts} failed=${posts.failed}`
    );
    const cronExpr = event?.cron ?? "";
    const isDailyRun = cronExpr === "0 3 * * *" || cronExpr === "*/30 * * * *" && now.getUTCHours() === 3 && now.getUTCMinutes() < 30 || cronExpr === "";
    if (!isDailyRun) {
      return { posts, members: { skipped: "not the 03:00 UTC run" }, webhook };
    }
    if (!env.BOT_TOKEN && !deps.telegramClient) {
      console.log("cron member refresh skipped: BOT_TOKEN not set");
      return { posts, members: { skipped: "BOT_TOKEN not set" }, webhook };
    }
    const client = deps.telegramClient ?? createTelegramClient(env.BOT_TOKEN ?? "", fetchFn);
    const members = await refreshMemberCounts(env, client, now);
    console.log(
      `cron member refresh done: checked=${members.checked} updated=${members.updated} failed=${members.failed}`
    );
    return { posts, members, webhook };
  };
}
__name(createScheduledHandler, "createScheduledHandler");

// src/index.ts
var app = createApp();
var scheduled = createScheduledHandler();
var src_default = {
  fetch(request, env, ctx) {
    return Promise.resolve(app.fetch(request, env, ctx));
  },
  scheduled(event, env, ctx) {
    return scheduled(event, env, ctx);
  }
};
export {
  src_default as default
};
//# sourceMappingURL=index.js.map
