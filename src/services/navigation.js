const sectionRoutes = { 'service-info': '/about', contact: '/contact', categories: '/categories', services: '/services' }
const simpleRoutes = { home: '/', products: '/products', cart: '/cart', admin: '/admin', account: '/account', compare: '/compare', 'not-found': '/404' }
const slug = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 100)

export function pageUrl(state, base = '/') {
  let path = simpleRoutes[state.page] || '/'
  const query = new URLSearchParams()
  if (state.page === 'home' && state.section) path = sectionRoutes[state.section] || '/'
  if (state.page === 'product') {
    const id = String(state.productId || '').replace(/^db-/, '')
    path = '/products/' + encodeURIComponent(id)
    if (state.productName) path += '/' + encodeURIComponent(slug(state.productName))
  }
  if (state.page === 'products') {
    if (state.category && state.category !== 'ყველა') path = '/categories/' + encodeURIComponent(state.category)
    if (state.search) query.set('search', state.search)
    if (state.brand && state.brand !== 'ყველა') query.set('brand', state.brand)
    if (state.discounted) query.set('offers', '1')
  }
  if (state.page === 'checkout') path = state.orderPlaced ? '/checkout/complete' : state.step === 3 ? '/checkout/payment' : '/checkout/details'
  if (state.page === 'compare' && state.ids?.length) query.set('ids', state.ids.join(','))
  if (state.page === 'payment-result') {
    path = '/payment/result'
    const source = new URLSearchParams(state.query || '')
    for (const key of ['payment', 'provider', 'order']) if (source.has(key)) query.set(key, source.get(key))
  }
  const prefix = '/' + base.replace(/^\/+|\/+$/g, '')
  const fullPath = prefix === '/' ? path : prefix + path
  return fullPath + (query.size ? '?' + query.toString() : '')
}

export function pageFromUrl(input, base = '/') {
  const url = new URL(input, 'https://local.invalid')
  const prefix = '/' + base.replace(/^\/+|\/+$/g, '')
  let path = url.pathname
  if (prefix !== '/' && (path === prefix || path.startsWith(prefix + '/'))) path = path.slice(prefix.length) || '/'
  path = path.replace(/\/+$/, '') || '/'
  if (url.searchParams.has('payment') || path === '/payment/result') {
    const query = new URLSearchParams()
    for (const key of ['payment', 'provider', 'order']) if (url.searchParams.has(key)) query.set(key, url.searchParams.get(key))
    return { page: 'payment-result', query: query.toString() }
  }
  if (path === '/' && ['#contact', '#categories', '#service-info', '#services'].includes(url.hash)) return { page: 'home', section: url.hash.slice(1) }
  for (const [section, route] of Object.entries(sectionRoutes)) if (path === route) return { page: 'home', section }
  if (path === '/products' || path.startsWith('/categories/')) {
    let category = 'ყველა'
    try { if (path.startsWith('/categories/')) category = decodeURIComponent(path.slice('/categories/'.length)) } catch { return { page: 'not-found' } }
    return { page: 'products', category, search: url.searchParams.get('search') || '', brand: url.searchParams.get('brand') || 'ყველა', discounted: url.searchParams.get('offers') === '1' }
  }
  if (path.startsWith('/products/')) {
    const parts = path.split('/').filter(Boolean)
    if (parts.length < 2 || parts.length > 3 || !/^\d+$/.test(parts[1])) return { page: 'not-found' }
    return { page: 'product', productId: 'db-' + parts[1] }
  }
  if (path === '/checkout' || path === '/checkout/details') return { page: 'checkout', step: 2 }
  if (path === '/checkout/payment' || path === '/checkout/complete') return { page: 'checkout', step: 3 }
  if (path === '/compare') return { page: 'compare', ids: (url.searchParams.get('ids') || '').split(',').filter(id => /^db-\d+$/.test(id)).slice(0, 2) }
  for (const [page, route] of Object.entries(simpleRoutes)) if (path === route) return { page }
  return { page: 'not-found' }
}
