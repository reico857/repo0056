export function maskBankCard(cardNumber: string): string {
  if (!cardNumber || cardNumber.length < 4) {
    return cardNumber || '';
  }
  return '****' + cardNumber.slice(-4);
}

export function maskIdCard(idCard: string): string {
  if (!idCard || idCard.length < 8) {
    return idCard || '';
  }
  return idCard.slice(0, 6) + '********' + idCard.slice(-4);
}

export function maskPhone(phone: string): string {
  if (!phone || phone.length < 11) {
    return phone || '';
  }
  return phone.slice(0, 3) + '****' + phone.slice(-4);
}
