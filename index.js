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

// src/db.ts
var COLS = "id, chat_id, username, slug, title, description, invite_link, member_count, photo_file_id, category, tags, status, clicks, last_active_at, last_refreshed_at, created_at, updated_at";
async function upsertChannel(db, input, nowIso) {
  await db.prepare(
    `INSERT INTO channels (chat_id, username, slug, title, description, invite_link, member_count, photo_file_id, category, tags, status, clicks, last_active_at, last_refreshed_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
       ON CONFLICT(chat_id) DO UPDATE SET
         username = excluded.username,
         slug = excluded.slug,
         title = excluded.title,
         description = excluded.description,
         invite_link = COALESCE(excluded.invite_link, channels.invite_link),
         member_count = excluded.member_count,
         photo_file_id = COALESCE(excluded.photo_file_id, channels.photo_file_id),
         category = excluded.category,
         tags = excluded.tags,
         status = excluded.status,
         last_active_at = excluded.last_active_at,
         last_refreshed_at = excluded.last_refreshed_at,
         updated_at = excluded.updated_at`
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
    nowIso,
    nowIso
  ).run();
  const row = await getChannelByChatId(db, input.chat_id);
  if (!row)
    throw new Error("upsert failed");
  return row;
}
__name(upsertChannel, "upsertChannel");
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
async function listNewest(db, limit) {
  const { results } = await db.prepare(`SELECT ${COLS} FROM channels WHERE status = 'active' ORDER BY created_at DESC LIMIT ?`).bind(limit).all();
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
    `SELECT ${COLS} FROM channels WHERE status = 'active' AND tags LIKE ? ORDER BY member_count DESC LIMIT ? OFFSET ?`
  ).bind(`%"${tag}"%`, limit, offset).all();
  return results;
}
__name(listByTag, "listByTag");
async function countByTag(db, tag) {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM channels WHERE status = 'active' AND tags LIKE ?`).bind(`%"${tag}"%`).first();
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
async function siteStats(db) {
  const row = await db.prepare(
    `SELECT COUNT(*) AS channels, COALESCE(SUM(member_count), 0) AS subscribers, COALESCE(SUM(clicks), 0) AS clicks
       FROM channels WHERE status = 'active'`
  ).first();
  return row ?? { channels: 0, subscribers: 0, clicks: 0 };
}
__name(siteStats, "siteStats");
async function categoryCounts(db) {
  const { results } = await db.prepare(`SELECT category, COUNT(*) AS n FROM channels WHERE status = 'active' GROUP BY category`).all();
  return new Map(results.map((r) => [r.category, r.n]));
}
__name(categoryCounts, "categoryCounts");
async function allTags(db) {
  const { results } = await db.prepare(`SELECT tags FROM channels WHERE status = 'active'`).all();
  const set = /* @__PURE__ */ new Set();
  for (const r of results) {
    try {
      for (const t of JSON.parse(r.tags))
        set.add(t);
    } catch {
    }
  }
  return [...set].sort();
}
__name(allTags, "allTags");
async function sitemapChannels(db, limit, offset) {
  const { results } = await db.prepare(
    `SELECT slug, updated_at FROM channels WHERE status = 'active' ORDER BY created_at ASC LIMIT ? OFFSET ?`
  ).bind(limit, offset).all();
  return results;
}
__name(sitemapChannels, "sitemapChannels");
async function countActive(db) {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM channels WHERE status = 'active'`).first();
  return row?.n ?? 0;
}
__name(countActive, "countActive");

// src/seo/engine.ts
var CATEGORIES = [
  { slug: "adult", name: "Adult 18+", keywords: ["adult", "18+", "hot", "nsfw", "sexy", "xxx", "porn", "erotic", "nude", "nudes", "onlyfans", "desi video", "hot video", "adult video", "18 plus", "\u{1F51E}"], intro: "Best adult Telegram channels and hot Telegram channel links for adults 18+ only. Browse the adult Telegram channels list, check subscriber counts and join with the official link." },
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
var STOPWORDS = /* @__PURE__ */ new Set(["the", "and", "for", "with", "official", "channel", "telegram", "join", "daily", "best", "free", "new", "all", "you", "your", "this", "that", "from", "https", "t.me"]);
function extractKeywords(title, username, description, category) {
  const cat = categoryBySlug(category);
  const words = `${title} ${description}`.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  const freq = /* @__PURE__ */ new Map();
  for (const w of words)
    freq.set(w, (freq.get(w) ?? 0) + 1);
  const topWords = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w]) => w);
  const phrases = [];
  const cleanTitle = title.replace(/[^\p{L}\p{N}\s]/gu, "").trim();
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
      "18+ telegram channel link",
      "hot telegram group link",
      "adult telegram group",
      "telegram adult channels list",
      "join adult telegram channel",
      "best hot telegram channels 2026",
      "adult telegram channel link"
    );
  } else {
    phrases.push(
      `best ${niche} telegram channels 2026`,
      `${niche} telegram channel`,
      `${niche} telegram channel link`,
      `join ${niche} telegram channel`,
      `${niche} telegram group link`,
      `best ${niche} telegram channels`
    );
  }
  for (const w of topWords)
    phrases.push(`${w} telegram channel`);
  const seen = /* @__PURE__ */ new Set();
  const tags = [];
  for (const p of phrases) {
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
  const handle = input.username ? `@${input.username}` : "private channel";
  const members = formatCount(input.member_count);
  const bio = input.description.trim();
  const title = clamp(
    input.username ? `${input.title} (@${input.username}) Telegram Channel | Join Official Link` : `${input.title} Telegram Channel | Join Official Link`,
    65
  );
  const description = clamp(
    `Join ${input.title} (${handle}) on Telegram \u2014 ${members} subscribers in ${cat.name}. ${bio || `Official ${cat.name.toLowerCase()} channel, verified active on ${input.siteName}.`} Get the official join link here.`,
    158
  );
  const h1 = input.username ? `${input.title} (@${input.username}) \u2014 Telegram Channel` : `${input.title} \u2014 Telegram Channel`;
  const adultNote = input.category === "adult" ? " This is an adult Telegram channel for users aged 18 and over; if you searched for a hot Telegram channel or an 18+ Telegram channel link, verify your age and local laws before joining." : "";
  const about = [
    `${input.title} is a Telegram channel listed in the ${cat.name} category on ${input.siteName}, the automatic Telegram channels directory. ${bio ? `The channel describes itself as: \u201C${bio}\u201D ` : ""}With ${input.member_count.toLocaleString("en-US")} subscribers (${members}) at the last verification, it is one of the active ${cat.name.toLowerCase()} channels that Telegram users follow for regular updates delivered straight to their phone, without algorithms deciding what they see.${adultNote}`,
    `Unlike social media feeds, a Telegram channel like ${input.title} sends every post directly to its subscribers, so joining means you never miss an update. ${input.username ? `The channel is public and reachable at t.me/${input.username}, which also makes it easy to share with friends or embed in other communities. ` : "This is a private channel, so access works through its official invite link. "}Our directory verifies the channel automatically through the ${input.siteName} bot: when the bot is added as an administrator, the channel title, description, avatar and subscriber count are synced in seconds and refreshed as new posts appear.`,
    `If you are looking for the best ${cat.name.toLowerCase()} Telegram channels in 2026, ${input.title} is worth adding to your list. Subscribers typically join channels in this category for timely posts, a focused topic, and a community that shares the same interest. Before joining, check the live stats above \u2014 subscriber count, category, username and last verified date \u2014 then tap the Join Telegram Channel button to open the official link. Joining is always free, you can mute notifications at any time, and leaving takes two taps inside Telegram.`,
    `Channel owners: listing on ${input.siteName} is automatic and free. Add the directory bot as an administrator to your channel and your page \u2014 with SEO title, description, keywords, structured data and sitemap entry \u2014 is generated instantly, helping new subscribers discover you on Google, Bing and other search engines.`
  ];
  const faqs = [
    {
      q: `How do I join ${input.title} on Telegram?`,
      a: `Tap the \u201CJoin Telegram Channel\u201D button on this page. It opens the official link${input.username ? ` (t.me/${input.username})` : ""} in Telegram, then press Join. It takes a few seconds and is completely free.`
    },
    {
      q: `How many subscribers does ${input.title} have?`,
      a: `${input.title} had ${input.member_count.toLocaleString("en-US")} subscribers (${members}) at the last automatic verification on ${input.siteName}. The count refreshes as the channel posts new content.`
    },
    {
      q: `Is ${input.title} the official channel?`,
      a: `This listing is synced directly from Telegram through the ${input.siteName} bot${input.username ? ` and points to the official @${input.username} username` : " and uses the channel's official invite link"}, so the join link on this page is the real one. Always check the username inside Telegram before sharing personal information.`
    },
    {
      q: `What category is ${input.title} in?`,
      a: `${input.title} is classified under ${cat.name} on ${input.siteName}. Browse the ${cat.name} category page to discover related Telegram channels with similar content.`
    }
  ];
  return { title, description, h1, about, faqs };
}
__name(channelSeo, "channelSeo");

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
    sendMessage: async (chatId, text) => {
      await call("sendMessage", { chat_id: chatId, text });
    }
  };
}
__name(createTelegramClient, "createTelegramClient");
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
async function syncChannel(env, client, chatRef, fallbackChat, now, fetchFn, ping = true) {
  let chat;
  let memberCount = 0;
  try {
    chat = await client.getChat(chatRef);
  } catch {
    if (!fallbackChat)
      throw new Error(`getChat failed for ${chatRef}`);
    chat = fallbackChat;
  }
  try {
    memberCount = await client.getChatMemberCount(chat.id);
  } catch {
    const existing = await getChannelByChatId(env.DB, chat.id);
    memberCount = existing?.member_count ?? 0;
  }
  const title = chat.title ?? chat.username ?? "Telegram Channel";
  const description = chat.description ?? "";
  const category = categorize(title, chat.username ?? null, description);
  const tags = extractKeywords(title, chat.username ?? null, description, category);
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
      photo_file_id: chat.photo?.big_file_id ?? null,
      category,
      tags,
      status: "active"
    },
    now.toISOString()
  );
  if (ping) {
    const origin = siteOrigin(env);
    await pingIndexers(env, [`${origin}/channel/${row.slug}`, `${origin}/category/${row.category}`], fetchFn);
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
async function handleUpdate(env, client, update, now, fetchFn) {
  const botUsername = (env.BOT_USERNAME ?? "Alisaxsbot").toLowerCase();
  if (update.my_chat_member) {
    const { chat, new_chat_member } = update.my_chat_member;
    if (chat.type !== "channel" && chat.type !== "supergroup")
      return { action: "ignored-non-channel" };
    if (new_chat_member.status === "administrator" || new_chat_member.status === "member") {
      const row = await syncChannel(env, client, chat.id, chat, now, fetchFn);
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
      return { action: `auto-registered:${row.slug}` };
    }
    await touchChannelActivity(env.DB, chat.id, now.toISOString());
    const lastRefresh = existing.last_refreshed_at ? Date.parse(existing.last_refreshed_at) : 0;
    if (now.getTime() - lastRefresh >= REFRESH_THROTTLE_MS) {
      const row = await syncChannel(env, client, chat.id, chat, now, fetchFn);
      return { action: `refreshed:${row.slug}` };
    }
    return { action: "activity-touched" };
  }
  if (update.message) {
    const msg = update.message;
    const fromId = msg.from?.id;
    const isAdmin = fromId !== void 0 && adminIds(env).has(fromId);
    const forwardedChat = msg.forward_origin?.type === "channel" ? msg.forward_origin.chat : msg.forward_from_chat;
    if (forwardedChat && (forwardedChat.type === "channel" || forwardedChat.type === "supergroup")) {
      const row = await syncChannel(env, client, forwardedChat.id, forwardedChat, now, fetchFn);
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
      await client.sendMessage(
        msg.chat.id,
        `\u{1F44B} ${env.SITE_NAME ?? "TGIndex"} directory bot.
Add @${env.BOT_USERNAME ?? "Alisaxsbot"} as an admin to your channel and it will be listed automatically in seconds.
Browse: ${siteOrigin(env)}`
      ).catch(() => void 0);
      return { action: "help" };
    }
    if (!isAdmin)
      return { action: "ignored-non-admin" };
    if (cmd === "/add") {
      const usernames = args.map((a) => a.replace(/^@/, "")).filter(Boolean);
      const done = [];
      for (const u of usernames) {
        try {
          const row = await syncChannel(env, client, `@${u}`, void 0, now, fetchFn);
          done.push(`\u2705 @${u} \u2192 /channel/${row.slug}`);
        } catch {
          done.push(`\u274C @${u} (not found or bot has no access)`);
        }
      }
      await client.sendMessage(msg.chat.id, done.join("\n") || "Usage: /add @channel1 @channel2").catch(() => void 0);
      return { action: `bulk-add:${usernames.length}` };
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
        `\u{1F4CA} ${env.SITE_NAME ?? "TGIndex"} stats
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
function esc(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
__name(esc, "esc");
var CSS = `
/* TGIndex theme \u2014 direction: an editorial index/ledger for Telegram channels.
   Anti-slop rules applied: no gradients, no glows, no emoji icons, no cards-in-cards,
   one accent (Telegram blue), hairline rules, tabular numbers, left-aligned hero. */
:root{
--bg:#0B1120;--surface:#0f1830;--surface2:#16223c;--text:#e9eff8;--muted:#9fb0c6;--faint:#6d7f99;
--border:#1e2b47;--border-strong:#2b3d63;--accent:#229ED9;--accent-hover:#1b87bd;--accent-ink:#7cc7ee;
--accent-soft:rgba(34,158,217,.13);--shadow:0 1px 2px rgba(2,6,17,.5),0 8px 24px -12px rgba(2,6,17,.55);
--r-sm:8px;--r-md:12px;--r-lg:16px;--ease:cubic-bezier(.22,1,.36,1);color-scheme:dark}
html[data-theme="light"]{
--bg:#fbfcfe;--surface:#ffffff;--surface2:#eef2f7;--text:#0d1626;--muted:#4d5f78;--faint:#7c8da6;
--border:#dde5ef;--border-strong:#c3d0e2;--accent:#229ED9;--accent-hover:#177cae;--accent-ink:#0f6ea3;
--accent-soft:rgba(34,158,217,.1);--shadow:0 1px 2px rgba(13,22,38,.05),0 10px 28px -14px rgba(13,22,38,.16);color-scheme:light}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
background:var(--bg);color:var(--text);line-height:1.55;font-size:16px;-webkit-font-smoothing:antialiased;
text-rendering:optimizeLegibility;-webkit-tap-highlight-color:transparent}
::selection{background:var(--accent);color:#fff}
a{color:var(--accent-ink);text-decoration:none}
a:hover{text-decoration:underline;text-underline-offset:3px}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}
.wrap{max-width:1120px;margin:0 auto;padding:0 20px}
.skip{position:absolute;left:-999px;top:0;background:var(--accent);color:#fff;padding:10px 16px;border-radius:0 0 var(--r-md) 0;z-index:50;font-weight:700}
.skip:focus{left:0}
/* Header */
header.site{border-bottom:1px solid var(--border);position:sticky;top:0;background:color-mix(in srgb,var(--bg) 88%,transparent);
backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);z-index:20}
.nav{display:flex;align-items:center;gap:20px;padding:12px 0;flex-wrap:wrap}
.logo{display:inline-flex;align-items:center;gap:9px;font-size:20px;font-weight:800;letter-spacing:-.02em;color:var(--text)}
.logo:hover{text-decoration:none}
.logo .mark{width:30px;height:30px;border-radius:50%;background:var(--accent);display:grid;place-items:center;flex:0 0 30px}
.logo .mark svg{width:16px;height:16px;fill:#fff;margin-left:-2px}
.logo span{color:var(--accent)}
.nav nav{display:flex;gap:4px;flex-wrap:wrap;margin-left:auto;align-items:center}
.nav nav a{color:var(--muted);font-weight:600;font-size:14.5px;padding:8px 11px;border-radius:var(--r-sm);
transition:color .16s var(--ease),background .16s var(--ease)}
.nav nav a:hover{color:var(--text);background:var(--surface2);text-decoration:none}
.theme-btn{background:transparent;color:var(--muted);border:1px solid var(--border);border-radius:999px;
padding:7px 13px;cursor:pointer;font-weight:600;font-size:13.5px;font-family:inherit;min-height:36px;
transition:color .16s var(--ease),border-color .16s var(--ease)}
.theme-btn:hover{color:var(--text);border-color:var(--border-strong)}
.theme-btn:active{transform:scale(.97)}
/* Hero \u2014 left aligned, first sentence before decoration */
.hero{padding:56px 0 8px;max-width:760px}
.hero h1{font-size:clamp(32px,5.4vw,52px);margin:0 0 14px;line-height:1.06;letter-spacing:-.028em;font-weight:800;text-wrap:balance}
.hero p{color:var(--muted);max-width:600px;margin:0 0 26px;font-size:17px;line-height:1.6}
.search{display:flex;gap:8px;max-width:600px}
.search input{flex:1;min-width:0;padding:14px 16px;border-radius:var(--r-md);border:1px solid var(--border-strong);
background:var(--surface);color:var(--text);font-size:16px;font-family:inherit;box-shadow:var(--shadow);
transition:border-color .16s var(--ease),box-shadow .16s var(--ease)}
.search input::placeholder{color:var(--faint)}
.search input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--accent);color:#fff;border:0;
border-radius:var(--r-md);padding:14px 24px;font-weight:700;font-size:15.5px;cursor:pointer;font-family:inherit;
min-height:48px;transition:background .16s var(--ease),transform .12s var(--ease)}
.btn:hover{background:var(--accent-hover);text-decoration:none}
.btn:active{transform:scale(.98)}
/* Stats \u2014 one divided ledger row, not floating cards */
.stats{display:flex;flex-wrap:wrap;margin:34px 0 6px;border-block:1px solid var(--border)}
.stat{padding:16px 28px 16px 0;margin-right:28px}
.stat+.stat{border-left:1px solid var(--border);padding-left:28px}
.stat b{font-size:28px;display:block;line-height:1.1;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.stat span{color:var(--faint);font-size:11.5px;text-transform:uppercase;letter-spacing:.09em;font-weight:700}
/* Category pills */
.pills{display:flex;gap:8px;flex-wrap:wrap;margin:22px 0 4px}
.pill{display:inline-flex;align-items:center;gap:6px;background:var(--surface);border:1px solid var(--border);
color:var(--text);border-radius:999px;padding:8px 15px;font-size:14px;font-weight:600;min-height:38px;
transition:border-color .16s var(--ease),color .16s var(--ease),background .16s var(--ease)}
.pill:hover{border-color:var(--accent);color:var(--accent-ink);text-decoration:none}
.pill small{color:var(--faint);font-variant-numeric:tabular-nums;font-weight:600}
/* Sections + channel grid */
h2.section{font-size:22px;margin:44px 0 16px;letter-spacing:-.018em;font-weight:800;
padding-top:26px;border-top:1px solid var(--border)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:16px;
display:flex;gap:13px;align-items:flex-start;color:var(--text);min-width:0;
transition:border-color .18s var(--ease),transform .18s var(--ease),box-shadow .18s var(--ease)}
.card:hover{border-color:var(--border-strong);text-decoration:none;transform:translateY(-2px);box-shadow:var(--shadow)}
.card:active{transform:translateY(0) scale(.995)}
.avatar{width:52px;height:52px;border-radius:50%;object-fit:cover;flex:0 0 52px;background:var(--surface2);
box-shadow:inset 0 0 0 1px var(--border)}
.card>span{min-width:0}
.card h3{margin:1px 0 1px;font-size:15.5px;line-height:1.32;font-weight:700;letter-spacing:-.008em;
overflow-wrap:anywhere}
.card .handle{color:var(--accent-ink);font-size:13px;font-weight:600;overflow-wrap:anywhere}
.card .meta{color:var(--muted);font-size:13px;margin-top:5px;display:flex;align-items:center;gap:5px;
font-variant-numeric:tabular-nums;flex-wrap:wrap}
.card .meta svg{width:14px;height:14px;fill:var(--faint);flex:0 0 14px}
.rank-main .desc{display:block;color:var(--muted);font-size:13px;line-height:1.45;margin-top:4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.rank-main .meta{display:block;color:var(--muted);font-size:12.5px;margin-top:2px}
.card .desc{color:var(--muted);font-size:13.5px;line-height:1.5;margin-top:6px;display:-webkit-box;
-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
/* Channel page */
.crumbs{color:var(--faint);font-size:13.5px;margin:22px 0 0}
.crumbs a{color:var(--muted)}
.channel-head{display:flex;gap:20px;align-items:center;flex-wrap:wrap;margin:20px 0 6px}
.channel-head .avatar{width:92px;height:92px;flex-basis:92px}
.channel-head h1{margin:0 0 6px;font-size:clamp(26px,4.2vw,38px);line-height:1.14;letter-spacing:-.024em;
font-weight:800;text-wrap:balance;overflow-wrap:anywhere}
.badge{display:inline-block;background:var(--accent-soft);color:var(--accent-ink);border-radius:999px;
padding:3px 11px;font-size:12px;font-weight:700}
.statsbar{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:24px 0;
border-block:1px solid var(--border)}
.statsbar .stat{padding:14px 18px 14px 0;margin:0}
.statsbar .stat+.stat{border-left:1px solid var(--border);padding-left:18px}
.statsbar .stat b{font-size:19px;overflow-wrap:anywhere}
.join-cta{margin:22px 0 6px}
.join-cta .btn{font-size:16.5px;padding:15px 32px;border-radius:999px}
.tags{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
.prose{max-width:740px}
.prose p{margin:0 0 14px;color:var(--text)}
.prose h2{letter-spacing:-.015em}
ol.steps{padding-left:22px}
ol.steps li{margin-bottom:9px}
ol.steps li::marker{color:var(--accent);font-weight:800}
.faq details{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);
padding:0 18px;margin:0 0 10px;transition:border-color .16s var(--ease)}
.faq details:hover{border-color:var(--border-strong)}
.faq summary{font-weight:700;cursor:pointer;padding:15px 0;list-style:none;display:flex;
justify-content:space-between;gap:14px;align-items:center}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"+";color:var(--accent);font-size:20px;font-weight:600;line-height:1;flex:0 0 auto}
.faq details[open ] summary::after{content:"\u2013"}
.faq details p{margin:0 0 16px;color:var(--muted)}
.pager{display:flex;gap:10px;justify-content:center;align-items:center;margin:32px 0;flex-wrap:wrap}
/* Footer */
footer.site{border-top:1px solid var(--border);margin-top:64px;padding:30px 0 calc(40px + env(safe-area-inset-bottom));
color:var(--muted);font-size:14px}
footer.site nav{display:flex;gap:6px 18px;flex-wrap:wrap;margin-bottom:14px}
footer.site nav a{color:var(--muted);font-weight:600}
footer.site nav a:hover{color:var(--text)}
footer.site p{max-width:680px;margin:0;color:var(--faint);line-height:1.6}
/* Responsive */
@media (max-width:640px){
.wrap{padding:0 16px}
.hero{padding:38px 0 4px}
.search{flex-direction:column}
.search .btn{width:100%}
.stats{display:grid;grid-template-columns:1fr 1fr}
.stat{padding:14px 16px 14px 0;margin:0}
.stat+.stat{border-left:0;padding-left:0}
.grid{grid-template-columns:1fr}
.nav{gap:10px}
.nav nav{margin-left:0;width:100%;overflow-x:auto;flex-wrap:nowrap;padding-bottom:2px;scrollbar-width:none}
.nav nav::-webkit-scrollbar{display:none}
.nav nav a{white-space:nowrap}
.channel-head{gap:14px}
.channel-head .avatar{width:72px;height:72px;flex-basis:72px}
.join-cta .btn{width:100%}
.statsbar{grid-template-columns:1fr 1fr}
.statsbar .stat+.stat{border-left:0;padding-left:0}
}

/* Directory/ranking layout (TGStat/TGramSearch-style density, own branding) */
.wrap{max-width:1240px}
.hero{padding:34px 0 4px;max-width:none}
.hero h1{font-size:clamp(28px,4vw,40px)}
.layout{display:grid;grid-template-columns:230px 1fr;gap:26px;align-items:start;margin-top:18px}
.side{position:sticky;top:76px;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:10px}
.side h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--faint);margin:6px 8px 10px}
.side a{display:flex;justify-content:space-between;gap:8px;padding:8px 9px;border-radius:8px;color:var(--text);font-size:14px;font-weight:600}
.side a:hover{background:var(--surface2);text-decoration:none;color:var(--accent-ink)}
.side a small{color:var(--faint);font-variant-numeric:tabular-nums}
.rank-head,.rank-row{display:grid;grid-template-columns:44px 1fr 130px 92px;gap:14px;align-items:center}
.rank-head{padding:10px 16px;color:var(--faint);font-size:11.5px;text-transform:uppercase;letter-spacing:.08em;font-weight:700;border:1px solid var(--border);border-bottom:0;border-radius:var(--r-md) var(--r-md) 0 0;background:var(--surface2)}
.rank-list{border:1px solid var(--border);border-radius:0 0 var(--r-md) var(--r-md);overflow:hidden;background:var(--surface)}
.rank-row{padding:13px 16px;border-top:1px solid var(--border);color:var(--text)}
.rank-row:first-child{border-top:0}
.rank-row:hover{background:var(--surface2);text-decoration:none}
.rank-num{font-size:19px;font-weight:800;color:var(--faint);text-align:center;font-variant-numeric:tabular-nums}
.rank-row:nth-child(1) .rank-num,.rank-row:nth-child(2) .rank-num,.rank-row:nth-child(3) .rank-num{color:var(--accent)}
.rank-main{display:flex;gap:12px;min-width:0;align-items:flex-start}
.rank-main .avatar{width:48px;height:48px;flex-basis:48px;border-radius:50%}
.rank-main h3{margin:0;font-size:15.5px;overflow-wrap:anywhere}
.subs{text-align:right}
.subs b{display:block;font-size:17px;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.subs span{color:var(--faint);font-size:11.5px;text-transform:uppercase;letter-spacing:.06em;font-weight:700}
.join-mini{display:inline-flex;justify-content:center;background:var(--accent);color:#fff;font-weight:700;font-size:13.5px;padding:9px 14px;border-radius:999px}
.channel-head{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:22px}
.statsbar{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:4px 18px}
h2.section{border-top:0;padding-top:0;margin:36px 0 14px}
@media (max-width:860px){.layout{grid-template-columns:1fr}.side{position:static}.side nav{display:flex;flex-wrap:wrap}.side a{flex:1 1 42%}}
@media (max-width:640px){.rank-head{display:none}.rank-list{border-radius:var(--r-md)}.rank-row{grid-template-columns:30px 1fr 78px;gap:10px;padding:12px}.join-mini{display:none}.subs b{font-size:15px}.rank-main .desc{display:none}}

/* ===== TGIndex v3 \u2014 research spec =====
   Direction: "live ranking ledger" \u2014 TGStat catalog framing + TGramSearch dense
   rows/category counts + Product Hunt ranked rows + TAAFT count-forward stats.
   Anti-slop (unslop/impeccable/hallmark): no purple gradients/glows/emoji icons,
   no eyebrow above every heading, no cards-in-cards, one accent + medal tints.
   Floor (hallmark/ui-ux-pro-max): 4.5:1 text, visible focus, reduced motion,
   44px targets, reflow at 375/390/768/1024/1440, no invented facts.
   Motion (emilkowalski): ease-out 120-180ms, press scale, animate only hover/press.
   System (open-design): every component reads the same token set below. */
:root{--gold:#f5b301;--silver:#b8c4d4;--bronze:#d08a4e;--green:#2fbf71;--red:#ff5a5a;
--surface3:#1b2a49;--ring:0 0 0 3px var(--accent-soft)}
html[data-theme="light"]{--surface3:#e3ebf5;--silver:#8fa3ba}
body{background:var(--bg)}
/* header */
header.site{box-shadow:0 1px 0 var(--border)}
.nav{padding:10px 0}
.logo{font-size:21px}
.nav nav a{font-size:14px}
.nav nav a.nav-cta{background:var(--accent);color:#fff;border-radius:999px;padding:9px 16px}
.nav nav a.nav-cta:hover{background:var(--accent-hover);color:#fff}
/* hero */
.hero{padding:44px 0 6px}
.hero h1{font-size:clamp(34px,4.6vw,54px);max-width:820px}
.hero h1 em{font-style:normal;color:var(--accent)}
.hero p{font-size:17.5px;max-width:660px}
.search{max-width:680px;background:var(--surface);border:1px solid var(--border-strong);border-radius:16px;padding:6px;box-shadow:var(--shadow);gap:6px}
.search input{border:0;box-shadow:none;background:transparent;padding:12px 14px}
.search input:focus{box-shadow:none}
.search:focus-within{border-color:var(--accent);box-shadow:var(--ring)}
.search .btn{border-radius:11px;padding:12px 26px}
.popular{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:14px 0 2px;font-size:13.5px;color:var(--faint)}
.popular a{color:var(--muted);font-weight:600;background:var(--surface);border:1px solid var(--border);padding:5px 12px;border-radius:999px}
.popular a:hover{color:var(--accent-ink);border-color:var(--accent);text-decoration:none}
/* stats ledger with accent tick */
.stats{margin-top:30px;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:6px 22px}
.stat{position:relative}
.stat b{font-size:30px}
.stat::before{content:"";position:absolute;left:0;top:18px;width:3px;height:34px;border-radius:3px;background:var(--accent);opacity:0}
.stats .stat{padding-left:16px}
.stats .stat::before{opacity:1}
.stats .stat+.stat{border-left:1px solid var(--border);padding-left:44px}
.stats .stat+.stat::before{left:28px}
/* section heads */
.sec-head{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin:38px 0 14px}
.sec-head h2{margin:0;font-size:23px;letter-spacing:-.02em;font-weight:800}
.sec-head a{font-size:14px;font-weight:700;white-space:nowrap}
.sec-sub{color:var(--muted);margin:-8px 0 16px;font-size:14.5px}
/* sidebar */
.side{padding:12px;border-radius:var(--r-lg)}
.side a{padding:9px 10px;border-radius:9px}
.side a small{background:var(--surface2);border-radius:999px;padding:1px 8px;font-size:12px}
.side a[href="/category/adult"]{color:var(--red)}
.side-cta{display:block!important;margin-top:12px;background:var(--accent-soft);border:1px dashed var(--accent);border-radius:var(--r-md);padding:14px!important}
.side-cta b{display:block;color:var(--accent-ink);font-size:14.5px;margin-bottom:3px}
.side-cta span{color:var(--muted);font-size:13px;line-height:1.45;font-weight:500}
.side-cta:hover{text-decoration:none;background:var(--accent-soft)}
/* ranking rows */
.rank-head{border-radius:var(--r-lg) var(--r-lg) 0 0;padding:11px 18px}
.rank-list{border-radius:0 0 var(--r-lg) var(--r-lg)}
.rank-row{padding:14px 18px;position:relative;transition:background .16s var(--ease)}
.rank-row::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--accent);opacity:0;transition:opacity .16s var(--ease)}
.rank-row:hover::before{opacity:1}
.rank-num{width:34px;height:34px;margin:0 auto;display:grid;place-items:center;border-radius:50%;font-size:15px;background:var(--surface2);color:var(--muted)}
.rank-row.top-1 .rank-num{background:var(--gold);color:#231a00}
.rank-row.top-2 .rank-num{background:var(--silver);color:#16202e}
.rank-row.top-3 .rank-num{background:var(--bronze);color:#2a1705}
.rank-main .avatar{width:52px;height:52px;flex-basis:52px}
.rank-main h3{font-size:16px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.vcheck{width:16px;height:16px;fill:var(--accent);flex:0 0 16px}
.vcheck .tick{fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.handle{font-size:13px}
.catchip{display:inline-block;background:var(--surface2);color:var(--muted);border-radius:999px;padding:2px 10px;font-size:11.5px;font-weight:700}
.catchip.adult{background:rgba(255,90,90,.14);color:var(--red)}
.subs b{font-size:18px}
.join-mini{padding:10px 18px;min-height:40px;align-items:center;transition:background .16s var(--ease),transform .12s var(--ease)}
.rank-row:hover .join-mini{background:var(--accent-hover)}
.join-mini:active{transform:scale(.96)}
/* page head (hub pages) */
.page-head{padding:34px 0 4px}
.page-head h1{font-size:clamp(28px,4vw,42px);letter-spacing:-.026em;line-height:1.1;margin:10px 0 10px;text-wrap:balance}
.page-head .prose{color:var(--muted);font-size:16.5px}
/* channel page */
.channel-cover{height:118px;border-radius:var(--r-lg) var(--r-lg) 0 0;margin-top:18px;border:1px solid var(--border);border-bottom:0;
background:radial-gradient(circle at 1px 1px,var(--border-strong) 1.2px,transparent 0) 0 0/22px 22px,var(--surface2)}
.channel-head{border-radius:0 0 var(--r-lg) var(--r-lg);margin-top:0;padding:0 24px 22px;align-items:flex-end}
.channel-head .avatar{width:104px;height:104px;flex-basis:104px;margin-top:-52px;border:4px solid var(--surface);background:var(--surface)}
.channel-head h1{margin-top:14px}
.badge.live{background:rgba(47,191,113,.15);color:var(--green)}
.badge.adult{background:rgba(255,90,90,.14);color:var(--red)}
.join-row{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:20px 0 4px}
.join-row .btn{border-radius:999px;padding:15px 34px;font-size:16.5px;box-shadow:0 10px 24px -10px rgba(34,158,217,.65)}
.join-note{color:var(--faint);font-size:13.5px}
.statsbar{border-radius:var(--r-lg);padding:6px 20px}
.statsbar .stat b{font-size:20px}
.prose h2.section,.faq h2.section{font-size:21px}
ol.steps{counter-reset:step;list-style:none;padding:0}
ol.steps li{counter-increment:step;position:relative;padding:2px 0 2px 46px;margin-bottom:14px;min-height:34px}
ol.steps li::before{content:counter(step);position:absolute;left:0;top:0;width:32px;height:32px;border-radius:50%;
background:var(--accent);color:#fff;font-weight:800;display:grid;place-items:center;font-size:15px}
.faq details{border-radius:var(--r-lg)}
.pill{transition:border-color .16s var(--ease),color .16s var(--ease),transform .12s var(--ease)}
.pill:active{transform:scale(.97)}
/* footer */
.foot-grid{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:28px;margin-bottom:28px}
.foot-grid h3{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--faint);margin:4px 0 12px}
.foot-nav{display:flex;flex-direction:column;gap:9px}
.foot-nav a{color:var(--muted);font-weight:600;font-size:14.5px}
.foot-brand p{margin-top:12px}
@media (max-width:860px){.foot-grid{grid-template-columns:1fr 1fr}}
@media (max-width:640px){
.hero{padding:30px 0 4px}
.search{flex-direction:row;padding:5px}
.search .btn{width:auto;padding:12px 18px}
.stats{padding:4px 16px}
.stats .stat{padding:12px 10px 12px 14px}
.stats .stat+.stat{border-left:0;padding-left:14px}
.stats .stat+.stat::before{left:0}
.stat b{font-size:24px}
.sec-head h2{font-size:20px}
.rank-row{grid-template-columns:36px 1fr 74px;padding:12px 12px}
.rank-num{width:30px;height:30px;font-size:13.5px}
.rank-main .avatar{width:46px;height:46px;flex-basis:46px}
.channel-cover{height:84px}
.channel-head{padding:0 16px 18px}
.channel-head .avatar{width:84px;height:84px;flex-basis:84px;margin-top:-42px}
.join-row .btn{width:100%}
.foot-grid{grid-template-columns:1fr 1fr;gap:20px}
}

@media (prefers-reduced-motion:reduce){
html{scroll-behavior:auto}
*,*::before,*::after{transition:none!important;animation:none!important}
.card:hover{transform:none}
}
`;
function layout(env, meta, body) {
  const origin = siteOrigin(env);
  const siteName = env.SITE_NAME ?? "TGIndex";
  const canonical = `${origin}${meta.path}`;
  const image = meta.image ?? `${origin}/media/avatar/fallback-T.svg`;
  const jsonLd = (meta.jsonLd ?? []).map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}<\/script>`).join("\n");
  const gsc = env.GOOGLE_SITE_VERIFICATION ? `<meta name="google-site-verification" content="${esc(env.GOOGLE_SITE_VERIFICATION)}">` : "";
  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark light">
<meta name="theme-color" content="#0B1120">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
${meta.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow">'}
<link rel="canonical" href="${esc(canonical)}">
${gsc}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(siteName)}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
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
<a class="logo" href="/"><span class="mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21.9 4.6 18.8 19.3c-.2 1-.8 1.3-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.5-1 .5l.4-5.6L19.8 4.5c.4-.4-.1-.6-.7-.2L6.6 12.2 1.2 10.5c-1.2-.4-1.2-1.2.2-1.7l21-8.1c1-.4 1.8.2 1.5 3.9Z"/></svg></span>${esc(siteName.replace(/Index$/, ""))}<span>Index</span></a>
<nav>
<a href="/trending">Trending</a>
<a href="/new">New</a>
<a class="nav-cta" href="/submit">+ Submit Channel</a>
<a href="/about">About</a>
<button class="theme-btn" type="button" onclick="var h=document.documentElement;h.dataset.theme=h.dataset.theme==='light'?'dark':'light';try{localStorage.setItem('tg-theme',h.dataset.theme)}catch(e){}" aria-label="Toggle dark or light theme">Theme</button>
</nav>
</div></header>
<main class="wrap" id="main">
${body}
</main>
<footer class="site"><div class="wrap">
<div class="foot-grid"><div class="foot-brand"><a class="logo" href="/"><span class="mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21.9 4.6 18.8 19.3c-.2 1-.8 1.3-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.5-1 .5l.4-5.6L19.8 4.5c.4-.4-.1-.6-.7-.2L6.6 12.2 1.2 10.5c-1.2-.4-1.2-1.2.2-1.7l21-8.1c1-.4 1.8.2 1.5 3.9Z"/></svg></span>${esc(siteName.replace(/Index$/, ""))}<span>Index</span></a><p>The automatic Telegram channels directory \u2014 verified listings, live subscriber counts, official join links.</p></div>
<div><h3>Discover</h3><nav class="foot-nav"><a href="/trending">Trending</a><a href="/new">New Channels</a><a href="/category/adult">Adult 18+</a><a href="/category/crypto-trading">Crypto</a></nav></div>
<div><h3>Directory</h3><nav class="foot-nav"><a href="/submit">Submit Channel</a><a href="/search">Search</a><a href="/about">About</a><a href="/contact">Contact</a></nav></div>
<div><h3>Legal</h3><nav class="foot-nav"><a href="/privacy-policy">Privacy Policy</a><a href="/terms">Terms</a><a href="/dmca">DMCA</a></nav></div></div>
<nav>
<a href="/">Home</a><a href="/trending">Trending</a><a href="/new">New Channels</a><a href="/submit">Submit</a>
<a href="/about">About</a><a href="/privacy-policy">Privacy Policy</a><a href="/terms">Terms</a><a href="/dmca">DMCA</a><a href="/contact">Contact</a>
</nav>
<p>${esc(siteName)} is an independent Telegram channels directory. Channels are listed automatically when the @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} bot is added as an administrator. Not affiliated with Telegram Messenger LLP.</p>
</div></footer>
<script>try{var t=localStorage.getItem('tg-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}<\/script>
</body>
</html>`;
}
__name(layout, "layout");
function avatarUrl(channel) {
  if (channel.photo_file_id)
    return `/media/avatar/${encodeURIComponent(channel.photo_file_id)}`;
  const initial = (channel.title.trim()[0] ?? "T").toUpperCase();
  return `/media/avatar/fallback-${encodeURIComponent(initial)}.svg`;
}
__name(avatarUrl, "avatarUrl");
function channelCard(channel, rank) {
  const cat = categoryBySlug(channel.category);
  return `<a class="rank-row${rank && rank <= 3 ? ` top top-${rank}` : ""}" href="/channel/${esc(channel.slug)}">
<span class="rank-num">${rank ?? "\xB7"}</span>
<span class="rank-main"><img class="avatar" src="${esc(avatarUrl(channel))}" alt="${esc(channel.title)} Telegram channel avatar" width="48" height="48" loading="lazy">
<span><h3>${esc(channel.title)} <svg class="vcheck" viewBox="0 0 24 24" aria-label="Verified active"><path d="M12 1.8 14.5 4l3.3-.3 1 3.2 3 1.4-1.3 3 1.3 3-3 1.4-1 3.2-3.3-.3L12 22.2 9.5 20l-3.3.3-1-3.2-3-1.4 1.3-3-1.3-3 3-1.4 1-3.2 3.3.3Z"/><path class="tick" d="m8.8 12.2 2.2 2.2 4.2-4.4"/></svg></h3>
${channel.username ? `<span class="handle">@${esc(channel.username)}</span>` : `<span class="handle">Private channel</span>`}
<span class="meta"><span class="catchip${channel.category === "adult" ? " adult" : ""}">${esc(cat.name)}</span></span>
${channel.description ? `<span class="desc">${esc(channel.description)}</span>` : ""}</span></span>
<span class="subs"><b>${channel.member_count.toLocaleString("en-US")}</b><span>subscribers</span></span>
<span class="join-mini">Join <span aria-hidden="true">\u2192</span></span></a>`;
}
__name(channelCard, "channelCard");
function channelGrid(channels) {
  if (channels.length === 0)
    return `<p>No channels listed yet. <a href="/submit">Add the first one</a> \u2014 it takes 5 seconds.</p>`;
  return `<div class="rank-head"><span>#</span><span>Channel</span><span style="text-align:right">Subscribers</span><span></span></div><div class="rank-list">${channels.map((ch, i) => channelCard(ch, i + 1)).join("\n")}</div>`;
}
__name(channelGrid, "channelGrid");
function categorySidebar(counts) {
  return `<aside class="side"><h2>Categories</h2><nav>${CATEGORIES.map(
    (c) => `<a href="/category/${c.slug}">${esc(c.name)}${counts ? `<small>${(counts.get(c.slug) ?? 0).toLocaleString("en-US")}</small>` : ""}</a>`
  ).join("")}</nav><a class="side-cta" href="/submit"><b>Own a channel?</b><span>Get listed free in 5 seconds \u2014 add the bot as admin.</span></a></aside>`;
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
function breadcrumbJsonLd(env, items) {
  const origin = siteOrigin(env);
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${origin}${item.path}`
    }))
  };
}
__name(breadcrumbJsonLd, "breadcrumbJsonLd");
function itemListJsonLd(env, channels) {
  const origin = siteOrigin(env);
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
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
  return `<div class="pager">${prev}<span class="pill">Page ${page} of ${totalPages}</span>${next}</div>`;
}
__name(pager, "pager");

// src/app.ts
var PAGE_SIZE = 24;
var SITEMAP_PAGE_SIZE = 5e4;
function parseTags(channel) {
  try {
    return JSON.parse(channel.tags);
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
function createApp(deps = {}) {
  const app2 = new Hono3();
  const fetchFn = deps.fetchFn ?? fetch;
  const now = deps.now ?? (() => /* @__PURE__ */ new Date());
  const clientFor = /* @__PURE__ */ __name((env) => deps.telegramClient ?? createTelegramClient(env.BOT_TOKEN ?? "", fetchFn), "clientFor");
  app2.get("/healthz", (c) => c.json({ ok: true, service: c.env.SITE_NAME ?? "TGIndex" }));
  app2.get("/", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGIndex";
    const origin = siteOrigin(env);
    const [stats, trending, newest, counts] = await Promise.all([
      siteStats(env.DB),
      listTrending(env.DB, 12),
      listNewest(env.DB, 12),
      categoryCounts(env.DB)
    ]);
    const body = `
<section class="hero">
<h1>Discover the best <em>Telegram channels</em>, ranked live</h1>
<p>${esc(siteName)} is the automatic Telegram channels directory. Channels are indexed in seconds when @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} is added as an admin \u2014 search ${stats.channels.toLocaleString("en-US")} verified channels below.</p>
<form class="search" action="/search" method="get" role="search">
<input type="search" name="q" placeholder="Search channels, @username, keywords\u2026" aria-label="Search Telegram channels">
<button class="btn" type="submit">Search</button>
</form>
<div class="popular"><span>Popular:</span><a href="/category/adult">Adult Telegram Channel</a><a href="/category/adult">Hot Telegram Channel</a><a href="/category/crypto-trading">Crypto</a><a href="/category/videos-media">Videos</a><a href="/trending">Trending</a></div>
<div class="stats">
<div class="stat"><b>${stats.channels.toLocaleString("en-US")}</b><span>Total Channels</span></div>
<div class="stat"><b>${formatCount(stats.subscribers)}</b><span>Total Subscribers</span></div>
<div class="stat"><b>${stats.clicks.toLocaleString("en-US")}</b><span>Join Clicks</span></div>
</div>
</section>
<div class="layout">${categorySidebar(counts)}<div>
<div class="sec-head" style="margin-top:0"><h2>Top Telegram Channels</h2><a href="/trending">View ranking \u2192</a></div><p class="sec-sub">Ranked by live subscriber count, verified automatically.</p>
${channelGrid(trending)}
<div class="sec-head"><h2>Recently Added</h2><a href="/new">View new \u2192</a></div><p class="sec-sub">Auto-indexed via @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} the second the bot became admin.</p>
${channelGrid(newest)}
</div></div>
<section class="prose">
<h2 class="section">About ${esc(siteName)} \u2014 Telegram Channels Directory</h2>
<p>${esc(siteName)} helps you find active Telegram channels by category, keyword and subscriber count. Every listing shows the official join link, live subscriber stats, category and related channels, so you can decide in seconds. Channel owners can get listed for free: add @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} as an administrator and your channel page is generated automatically with full SEO metadata, structured data and a sitemap entry that search engines can index immediately.</p>
<p>Browse <a href="/trending">trending channels</a>, explore the <a href="/new">newest additions</a>, or pick a category above to discover communities in entertainment, crypto, tech, gaming, education and more.</p>
</section>`;
    return c.html(
      layout(
        env,
        {
          title: `${siteName} \u2014 Telegram Channels Directory | Find & Join Channels`,
          description: `Discover ${stats.channels.toLocaleString("en-US")} verified Telegram channels by category and keyword. Official join links, live subscriber counts and trending channels on ${siteName}.`,
          path: "/",
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: siteName,
              url: `${origin}/`,
              potentialAction: {
                "@type": "SearchAction",
                target: `${origin}/search?q={search_term_string}`,
                "query-input": "required name=search_term_string"
              }
            },
            { "@context": "https://schema.org", "@type": "Organization", name: siteName, url: `${origin}/` }
          ]
        },
        body
      )
    );
  });
  app2.get("/channel/:slug", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGIndex";
    const origin = siteOrigin(env);
    const channel = await getChannelBySlug(env.DB, c.req.param("slug"));
    if (!channel || channel.status !== "active")
      return c.notFound();
    const cat = categoryBySlug(channel.category);
    const seo = channelSeo({ ...channel, siteName });
    const tags = parseTags(channel);
    const related = await listRelated(env.DB, channel.category, channel.chat_id, 6);
    const verified = (channel.last_refreshed_at ?? channel.updated_at).slice(0, 10);
    const body = `
<nav class="crumbs"><a href="/">Home</a> \u203A <a href="/category/${cat.slug}">${esc(cat.name)}</a> \u203A ${esc(channel.title)}</nav>
<div class="channel-cover" aria-hidden="true"></div>
<div class="channel-head">
<img class="avatar" src="${esc(avatarUrl(channel))}" alt="${esc(channel.title)} Telegram channel avatar" width="88" height="88">
<div>
<h1>${esc(seo.h1)}</h1>
<p><span class="badge live">\u25CF Verified Active</span> <span class="badge${channel.category === "adult" ? " adult" : ""}">${esc(cat.name)}${channel.category === "adult" ? " \xB7 18+" : ""}</span>
${channel.username ? `<a href="https://t.me/${esc(channel.username)}">@${esc(channel.username)}</a>` : "Private channel"}</p>
</div>
</div>
<div class="join-row"><a class="btn" href="/go/${esc(channel.slug)}" rel="nofollow noopener">Join Telegram Channel \u2192</a><span class="join-note">${formatCount(channel.member_count)} subscribers \xB7 official link \xB7 free to join</span></div>
<div class="statsbar">
<div class="stat"><b>${formatCount(channel.member_count)}</b><span>Subscribers</span></div>
<div class="stat"><b>${esc(cat.name)}</b><span>Category</span></div>
<div class="stat"><b>${channel.username ? "@" + esc(channel.username) : "Private"}</b><span>Username</span></div>
<div class="stat"><b>Active</b><span>Status</span></div>
<div class="stat"><b>${esc(verified)}</b><span>Last Verified</span></div>
</div>
${channel.description ? `<section class="prose"><h2 class="section">Channel Description</h2><p>${esc(channel.description)}</p></section>` : ""}
<section class="prose">
<h2 class="section">About ${esc(channel.title)}</h2>
${seo.about.map((p) => `<p>${esc(p)}</p>`).join("\n")}
</section>
<section class="prose">
<h2 class="section">How to Join ${esc(channel.title)} on Telegram</h2>
<ol class="steps">
<li>Tap the <strong>Join Telegram Channel</strong> button above \u2014 it opens the official link${channel.username ? ` (t.me/${esc(channel.username)})` : ""}.</li>
<li>If Telegram is not installed, install it free from your app store and create an account with your phone number.</li>
<li>Press <strong>Join</strong> inside Telegram. You will start receiving ${esc(channel.title)} posts instantly; mute or leave anytime.</li>
</ol>
</section>
<section>
<h2 class="section">Keywords & Tags</h2>
${tagPills(tags)}
</section>
<section class="faq prose">
<h2 class="section">${esc(channel.title)} \u2014 Frequently Asked Questions</h2>
${seo.faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n")}
</section>
<section>
<h2 class="section">Related Telegram Channels</h2>
${channelGrid(related)}
</section>`;
    return c.html(
      layout(
        env,
        {
          title: seo.title,
          description: seo.description,
          path: `/channel/${channel.slug}`,
          image: `${origin}${avatarUrl(channel)}`,
          jsonLd: [
            {
              "@context": "https://schema.org",
              "@type": "WebPage",
              name: seo.title,
              description: seo.description,
              url: `${origin}/channel/${channel.slug}`,
              interactionStatistic: {
                "@type": "InteractionCounter",
                interactionType: "https://schema.org/FollowAction",
                userInteractionCount: channel.member_count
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
    const channel = await getChannelBySlug(c.env.DB, c.req.param("slug"));
    if (!channel || channel.status !== "active")
      return c.notFound();
    await incrementClicks(c.env.DB, channel.slug);
    return c.redirect(joinUrl(channel), 302);
  });
  app2.get("/category/:slug", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGIndex";
    const cat = CATEGORIES.find((x) => x.slug === c.req.param("slug"));
    if (!cat)
      return c.notFound();
    const page = Math.max(1, Number(c.req.query("page") ?? 1) || 1);
    const [channels, total] = await Promise.all([
      listByCategory(env.DB, cat.slug, PAGE_SIZE, (page - 1) * PAGE_SIZE),
      countByCategory(env.DB, cat.slug)
    ]);
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const body = `
<nav class="crumbs"><a href="/">Home</a> \u203A ${esc(cat.name)}</nav>
<div class="page-head"><h1>Best ${esc(cat.name)} Telegram Channels${page > 1 ? ` \u2014 Page ${page}` : ""}</h1>
<p class="prose">${esc(cat.intro)} ${total.toLocaleString("en-US")} channels are currently listed in this category, sorted by subscribers.</p></div>
${categoryPills()}
${channelGrid(channels)}
${pager(`/category/${cat.slug}`, page, totalPages)}`;
    return c.html(
      layout(
        env,
        {
          title: `Best ${cat.name} Telegram Channels 2026 | ${siteName}`,
          description: `Join the best ${cat.name.toLowerCase()} Telegram channels \u2014 ${total.toLocaleString("en-US")} verified channels with official join links and live subscriber counts on ${siteName}.`,
          path: `/category/${cat.slug}${page > 1 ? `?page=${page}` : ""}`,
          jsonLd: [
            { "@context": "https://schema.org", "@type": "CollectionPage", name: `${cat.name} Telegram Channels` },
            itemListJsonLd(env, channels),
            breadcrumbJsonLd(env, [
              { name: "Home", path: "/" },
              { name: cat.name, path: `/category/${cat.slug}` }
            ])
          ]
        },
        body
      )
    );
  });
  app2.get("/tag/:slug", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGIndex";
    const tag = c.req.param("slug");
    const label = tagLabel(tag);
    const page = Math.max(1, Number(c.req.query("page") ?? 1) || 1);
    const [channels, total] = await Promise.all([
      listByTag(env.DB, tag, PAGE_SIZE, (page - 1) * PAGE_SIZE),
      countByTag(env.DB, tag)
    ]);
    if (total === 0)
      return c.notFound();
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const body = `
<nav class="crumbs"><a href="/">Home</a> \u203A Tags \u203A ${esc(label)}</nav>
<div class="page-head"><h1>${esc(label)} \u2014 Telegram Channels</h1>
<p class="prose">Telegram channels matching \u201C${esc(label.toLowerCase())}\u201D, verified automatically by @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} and sorted by subscribers. Tap a channel to see its official join link, live stats and related channels.</p></div>
${channelGrid(channels)}
${pager(`/tag/${tag}`, page, totalPages)}`;
    return c.html(
      layout(
        env,
        {
          title: `${label} | Telegram Channels \u2014 ${siteName}`,
          description: `Find Telegram channels for ${label.toLowerCase()} \u2014 ${total.toLocaleString("en-US")} verified channels with official join links on ${siteName}.`,
          path: `/tag/${tag}${page > 1 ? `?page=${page}` : ""}`,
          jsonLd: [
            { "@context": "https://schema.org", "@type": "CollectionPage", name: `${label} Telegram Channels` },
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
  const listPage = /* @__PURE__ */ __name((kind) => async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGIndex";
    const channels = kind === "trending" ? await listTrending(env.DB, 48) : await listNewest(env.DB, 48);
    const heading = kind === "trending" ? "Trending Telegram Channels" : "New Telegram Channels";
    const intro = kind === "trending" ? "The most-subscribed Telegram channels in the directory right now, ranked by live subscriber count." : `The newest Telegram channels auto-indexed by @${env.BOT_USERNAME ?? "Alisaxsbot"}, most recent first.`;
    const body = `<div class="page-head"><h1>${heading}</h1><p class="prose">${esc(intro)}</p></div>${categoryPills()}${channelGrid(channels)}`;
    return c.html(
      layout(
        env,
        {
          title: `${kind === "trending" ? "Trending" : "New"} Telegram Channels | ${siteName}`,
          description: `${intro} Official join links and subscriber counts on ${siteName}.`,
          path: `/${kind}`,
          jsonLd: [
            { "@context": "https://schema.org", "@type": "CollectionPage", name: heading },
            itemListJsonLd(env, channels)
          ]
        },
        body
      )
    );
  }, "listPage");
  app2.get("/trending", listPage("trending"));
  app2.get("/new", listPage("new"));
  app2.get("/search", async (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGIndex";
    const q = (c.req.query("q") ?? "").trim();
    const channels = q ? await searchChannels(env.DB, q.replace(/^@/, ""), 48) : [];
    const body = `
<div class="page-head"><h1>Search Telegram Channels</h1></div>
<form class="search" action="/search" method="get" role="search" style="margin:18px 0">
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
  app2.get("/submit", (c) => {
    const env = c.env;
    const siteName = env.SITE_NAME ?? "TGIndex";
    const bot = env.BOT_USERNAME ?? "Alisaxsbot";
    const body = `
<h1>Submit Your Telegram Channel \u2014 Free, Automatic, 5 Seconds</h1>
<section class="prose">
<p>Listing on ${esc(siteName)} is 100% automatic. There is no form and no manual review queue:</p>
<ol class="steps">
<li>Open your Telegram channel and go to <strong>Channel Info \u2192 Administrators \u2192 Add Admin</strong>.</li>
<li>Search for <strong>@${esc(bot)}</strong> and add it as an administrator (it only needs permission to read channel info and posts).</li>
<li>Done. Within seconds your channel is synced, categorized, given an SEO page at <code>/channel/your-username</code>, added to the sitemap, and pinged to search engines via IndexNow.</li>
</ol>
<p>Your listing stays up to date automatically: subscriber count, title, description and avatar refresh as you post. If you remove @${esc(bot)} from admins, the listing is deactivated automatically.</p>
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
      description: "About TGIndex, the automatic Telegram channels directory.",
      body: (env) => `<h1>About ${esc(env.SITE_NAME ?? "TGIndex")}</h1><section class="prose">
<p>${esc(env.SITE_NAME ?? "TGIndex")} is an automatic directory of Telegram channels. When a channel owner adds @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} as an administrator, the channel is indexed instantly \u2014 title, description, avatar, subscriber count and category \u2014 and published as a search-engine-friendly page with an official join link.</p>
<p>Our goal is simple: help people discover active, verified Telegram channels, and help channel owners get discovered on Google and other search engines without paying for listings.</p></section>`
    },
    "/privacy-policy": {
      title: "Privacy Policy",
      description: "Privacy policy for the TGIndex Telegram channels directory.",
      body: (env) => `<h1>Privacy Policy</h1><section class="prose">
<p>${esc(env.SITE_NAME ?? "TGIndex")} stores only public Telegram channel metadata (title, username, description, avatar, subscriber count) provided by the Telegram Bot API when @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} is added as a channel administrator, plus anonymous join-click counts.</p>
<p>We do not collect visitor accounts, passwords or payment data. Standard server logs may include IP addresses for security and abuse prevention. Channel owners can remove their listing at any time by removing the bot from channel administrators, which deactivates the listing automatically.</p></section>`
    },
    "/terms": {
      title: "Terms of Service",
      description: "Terms of service for the TGIndex Telegram channels directory.",
      body: (env) => `<h1>Terms of Service</h1><section class="prose">
<p>By using ${esc(env.SITE_NAME ?? "TGIndex")} you agree to use the directory lawfully. Channel listings are provided \u201Cas is\u201D from public Telegram metadata; we do not endorse listed channels and are not responsible for their content.</p>
<p>Listings that violate applicable law or Telegram's Terms of Service may be removed without notice. ${esc(env.SITE_NAME ?? "TGIndex")} is not affiliated with Telegram Messenger LLP.</p></section>`
    },
    "/dmca": {
      title: "DMCA",
      description: "DMCA and content removal policy for TGIndex.",
      body: (env) => `<h1>DMCA & Content Removal</h1><section class="prose">
<p>${esc(env.SITE_NAME ?? "TGIndex")} indexes only public channel metadata (title, description, avatar) and links to channels hosted on Telegram; we do not host channel content.</p>
<p>If you are a rights holder or channel owner and want a listing removed, the fastest way is to remove @${esc(env.BOT_USERNAME ?? "Alisaxsbot")} from the channel's administrators \u2014 the listing deactivates automatically. For other requests, contact us via the <a href="/contact">contact page</a> with the listing URL and proof of ownership.</p></section>`
    },
    "/contact": {
      title: "Contact",
      description: "Contact the TGIndex team.",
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
            title: `${page.title} | ${c.env.SITE_NAME ?? "TGIndex"}`,
            description: page.description,
            path
          },
          page.body(c.env)
        )
      )
    );
  }
  app2.get("/media/avatar/:fileId", async (c) => {
    const fileId = decodeURIComponent(c.req.param("fileId"));
    const cacheHeaders = {
      "cache-control": "public, max-age=86400, s-maxage=604800"
    };
    if (fileId.startsWith("fallback-")) {
      const initial = esc(fileId.replace("fallback-", "").replace(/\.svg$/, "").slice(0, 2).toUpperCase() || "T");
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" rx="80" fill="#229ED9"/><text x="50%" y="54%" font-family="system-ui,sans-serif" font-size="72" font-weight="700" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${initial}</text></svg>`;
      return new Response(svg, { headers: { "content-type": "image/svg+xml", ...cacheHeaders } });
    }
    try {
      const client = clientFor(c.env);
      const { file_path } = await client.getFile(fileId);
      const upstream = await fetchFn(`https://api.telegram.org/file/bot${c.env.BOT_TOKEN ?? ""}/${file_path}`);
      if (!upstream.ok || !upstream.body)
        throw new Error("avatar fetch failed");
      return new Response(upstream.body, {
        headers: {
          "content-type": upstream.headers.get("content-type") ?? "image/jpeg",
          ...cacheHeaders
        }
      });
    } catch {
      return c.redirect("/media/avatar/fallback-T.svg", 302);
    }
  });
  const xml = /* @__PURE__ */ __name((body) => new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300" } }), "xml");
  app2.get("/sitemap.xml", async (c) => {
    const origin = siteOrigin(c.env);
    const total = await countActive(c.env.DB);
    const channelFiles = Math.max(1, Math.ceil(total / SITEMAP_PAGE_SIZE));
    const nowIso = now().toISOString();
    const entries = [
      `${origin}/sitemap-static.xml`,
      `${origin}/sitemap-categories.xml`,
      `${origin}/sitemap-tags.xml`,
      ...Array.from({ length: channelFiles }, (_, i) => `${origin}/sitemap-channels-${i + 1}.xml`)
    ];
    return xml(
      `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((loc) => `<sitemap><loc>${esc(loc)}</loc><lastmod>${nowIso}</lastmod></sitemap>`).join("\n")}
</sitemapindex>`
    );
  });
  app2.get("/sitemap-static.xml", (c) => {
    const origin = siteOrigin(c.env);
    const paths = ["/", "/trending", "/new", "/submit", "/about", "/privacy-policy", "/terms", "/dmca", "/contact"];
    const nowIso = now().toISOString();
    return xml(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `<url><loc>${origin}${p}</loc><lastmod>${nowIso}</lastmod></url>`).join("\n")}
</urlset>`
    );
  });
  app2.get("/sitemap-categories.xml", (c) => {
    const origin = siteOrigin(c.env);
    const nowIso = now().toISOString();
    return xml(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${CATEGORIES.map(
        (cat) => `<url><loc>${origin}/category/${cat.slug}</loc><lastmod>${nowIso}</lastmod></url>`
      ).join("\n")}
</urlset>`
    );
  });
  app2.get("/sitemap-tags.xml", async (c) => {
    const origin = siteOrigin(c.env);
    const tags = await allTags(c.env.DB);
    const nowIso = now().toISOString();
    return xml(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${tags.map((t) => `<url><loc>${origin}/tag/${esc(t)}</loc><lastmod>${nowIso}</lastmod></url>`).join("\n")}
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
        "Disallow: /api/",
        "Disallow: /search?",
        "Disallow: /go/",
        "",
        `Sitemap: ${origin}/sitemap.xml`,
        ""
      ].join("\n"),
      { headers: { "content-type": "text/plain; charset=utf-8" } }
    );
  });
  app2.get("/rss.xml", async (c) => {
    const env = c.env;
    const origin = siteOrigin(env);
    const siteName = env.SITE_NAME ?? "TGIndex";
    const channels = await listNewest(env.DB, 100);
    const items = channels.map(
      (ch) => `<item>
<title>${esc(ch.title)}${ch.username ? ` (@${esc(ch.username)})` : ""} \u2014 Telegram Channel</title>
<link>${origin}/channel/${esc(ch.slug)}</link>
<guid isPermaLink="true">${origin}/channel/${esc(ch.slug)}</guid>
<pubDate>${new Date(ch.created_at).toUTCString()}</pubDate>
<description>${esc(ch.description || `${formatCount(ch.member_count)} subscribers \xB7 ${categoryBySlug(ch.category).name}`)}</description>
</item>`
    ).join("\n");
    return xml(
      `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(siteName)} \u2014 New Telegram Channels</title>
<link>${origin}/</link>
<description>Latest Telegram channels indexed automatically by @${esc(env.BOT_USERNAME ?? "Alisaxsbot")}</description>
<atom:link href="${origin}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
</channel>
</rss>`
    );
  });
  app2.get("/:file{.+\\.txt}", (c) => {
    const file = c.req.param("file");
    const key = c.env.INDEXNOW_KEY;
    if (key && file === `${key}.txt`) {
      return new Response(key, { headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    return c.notFound();
  });
  app2.post("/api/telegram/webhook", async (c) => {
    const env = c.env;
    const secret = env.TELEGRAM_WEBHOOK_SECRET;
    if (!secret)
      return c.json({ ok: false, error: "webhook secret not configured" }, 503);
    if (c.req.header("x-telegram-bot-api-secret-token") !== secret) {
      return c.json({ ok: false, error: "unauthorized" }, 401);
    }
    let update;
    try {
      update = await c.req.json();
    } catch {
      return c.json({ ok: false, error: "invalid json" }, 400);
    }
    try {
      const result = await handleUpdate(env, clientFor(env), update, now(), fetchFn);
      return c.json({ ok: true, ...result });
    } catch (err) {
      console.error("webhook handler error", err);
      return c.json({ ok: true, action: "error-logged" });
    }
  });
  app2.notFound(
    (c) => c.html(
      layout(
        c.env,
        {
          title: `Page Not Found | ${c.env.SITE_NAME ?? "TGIndex"}`,
          description: "This page or channel was not found. Browse trending Telegram channels instead.",
          path: new URL(c.req.url).pathname,
          noindex: true
        },
        `<h1>404 \u2014 Not Found</h1><p class="prose">This channel or page does not exist (or was deactivated). Browse <a href="/trending">trending channels</a> or <a href="/submit">submit your channel</a>.</p>`
      ),
      404
    )
  );
  return app2;
}
__name(createApp, "createApp");

// src/index.ts
var app = createApp();
var src_default = {
  fetch(request, env, ctx) {
    return Promise.resolve(app.fetch(request, env, ctx));
  }
};
export {
  src_default as default
};
//# sourceMappingURL=index.js.map
