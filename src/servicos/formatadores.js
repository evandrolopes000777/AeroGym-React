export function formatarCpf(cpf) {
  const digitos = String(cpf || '').replace(/\D/g, '')
  if (digitos.length !== 11) return cpf || '—'
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`
}

export function formatarDataLocal(data) {
  if (!data) return '—'
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

export function formatarFormaPagamento(forma) {
  const rotulos = {
    DINHEIRO: 'Dinheiro',
    PIX: 'PIX',
    CARTAO_CREDITO: 'Cartão de Crédito',
    CARTAO_DEBITO: 'Cartão de Débito',
  }
  return rotulos[forma] || forma || '—'
}

function formatarDataISO(data) {
  return [data.getFullYear(), String(data.getMonth() + 1).padStart(2, '0'), String(data.getDate()).padStart(2, '0')].join('-')
}

export function obterDataHoje() {
  return formatarDataISO(new Date())
}

export function obterDataOntem() {
  const data = new Date()
  data.setDate(data.getDate() - 1)
  return formatarDataISO(data)
}
