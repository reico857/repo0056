import { Injectable } from '@nestjs/common';

@Injectable()
export class MockBankProvider {
  async validate(cardNumber: string): Promise<{ valid: boolean; message: string }> {
    const cleanNumber = cardNumber.replace(/\s/g, '');
    
    if (cleanNumber.length < 10 || cleanNumber.length > 19) {
      return { valid: false, message: '银行卡号长度不正确' };
    }
    
    if (!/^\d+$/.test(cleanNumber)) {
      return { valid: false, message: '银行卡号只能包含数字' };
    }
    
    return { valid: true, message: '银行卡校验通过' };
  }
}
