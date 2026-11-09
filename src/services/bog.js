export function loadBogSdk(clientId, browser = window, documentRef = document) {
  if (!clientId) return Promise.reject(new Error('BOG-ის Client ID არ არის კონფიგურირებული.'))
  if (browser.BOG?.Calculator?.open) return Promise.resolve(browser.BOG)
  if (browser.__bogSdkPromise) return browser.__bogSdkPromise
  browser.__bogSdkPromise = new Promise((resolve, reject) => {
    const script = documentRef.createElement('script')
    const fail = () => {
      clearTimeout(timer)
      script.remove()
      browser.__bogSdkPromise = null
      reject(new Error('BOG-ის კალკულატორი ვერ ჩაიტვირთა. სცადეთ ხელახლა.'))
    }
    const timer = setTimeout(fail, 20000)
    script.src = `https://webstatic.bog.ge/bog-sdk/bog-sdk.js?version=2&client_id=${encodeURIComponent(clientId)}`
    script.async = true
    script.onerror = fail
    script.onload = () => {
      if (!browser.BOG?.Calculator?.open) return fail()
      clearTimeout(timer)
      resolve(browser.BOG)
    }
    documentRef.head.appendChild(script)
  })
  return browser.__bogSdkPromise
}

export function calculatorOptions(method, total, callbacks) {
  if (!['bog-installment', 'bog-parts'].includes(method)) throw new Error('Unsupported BOG method')
  if (!(Number(total) > 0)) throw new Error('Invalid order total')
  return { ...callbacks, amount: Number(total), bnpl: method === 'bog-parts' }
}

export function loanSelection(selected, paymentAccessToken) {
  if (!Number.isInteger(selected?.month) || selected.month <= 0 || typeof selected.discount_code !== 'string' || !selected.discount_code.trim()) {
    throw new Error('აირჩიეთ განვადების პირობები ბანკის კალკულატორში.')
  }
  return { installmentMonth: selected.month, installmentType: selected.discount_code, paymentAccessToken }
}

export function paymentResultFromStatus(status) {
  if (status === 'paid') return 'success'
  if (['failed', 'cancelled', 'refunded', 'partially_refunded'].includes(status)) return 'error'
  return 'pending'
}
