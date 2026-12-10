export function toExpressRequestUrl(url, routeParam) {
  const requestUrl = new URL(url || '/', 'http://localhost')
  const routedPath = Array.isArray(routeParam)
    ? routeParam[0]
    : routeParam || requestUrl.searchParams.get('__vercel_path')

  requestUrl.searchParams.delete('__vercel_path')

  const pathname = routedPath
    ? `/api/${String(routedPath).replace(/^\/+/, '')}`
    : requestUrl.pathname.startsWith('/api/')
      ? requestUrl.pathname
      : `/api${requestUrl.pathname === '/' ? '' : requestUrl.pathname}`

  return `${pathname}${requestUrl.search}`
}
