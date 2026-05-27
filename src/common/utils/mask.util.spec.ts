import { maskBankCard, maskIdCard, maskPhone } from './mask.util';

describe('mask.util', () => {
  describe('maskBankCard', () => {
    describe('主路径 - 正常银行卡号脱敏', () => {
      it('应该保留最后4位，前面用****替换', () => {
        const cardNumber = '6222021234567890123';
        const result = maskBankCard(cardNumber);

        expect(result).toBe('****0123');
      });

      it('对于16位银行卡号，应该保留最后4位', () => {
        const cardNumber = '4111111111111111';
        const result = maskBankCard(cardNumber);

        expect(result).toBe('****1111');
      });

      it('对于19位银行卡号，应该保留最后4位', () => {
        const cardNumber = '6222021234567890123';
        const result = maskBankCard(cardNumber);

        expect(result).toBe('****0123');
      });
    });

    describe('边界路径 - 短银行卡号处理', () => {
      it('当卡号长度小于4位时，应该返回原值', () => {
        const shortCard = '123';
        const result = maskBankCard(shortCard);

        expect(result).toBe('123');
      });

      it('当卡号长度等于4位时，应该正常脱敏', () => {
        const cardOf4 = '1234';
        const result = maskBankCard(cardOf4);

        expect(result).toBe('****1234');
      });

      it('当卡号为空字符串时，应该返回空字符串', () => {
        const emptyCard = '';
        const result = maskBankCard(emptyCard);

        expect(result).toBe('');
      });
    });

    describe('边界路径 - null/undefined 处理', () => {
      it('当输入为 null 时，应该返回空字符串', () => {
        const result = maskBankCard(null as unknown as string);

        expect(result).toBe('');
      });

      it('当输入为 undefined 时，应该返回空字符串', () => {
        const result = maskBankCard(undefined as unknown as string);

        expect(result).toBe('');
      });
    });

    describe('边界路径 - 特殊字符处理', () => {
      it('当卡号包含特殊字符时，应该只处理长度，保留特殊字符', () => {
        const cardWithDash = '6222-0212-3456-7890';
        const result = maskBankCard(cardWithDash);

        expect(result).toBe('****7890');
      });

      it('当卡号包含空格时，应该只处理长度，保留空格', () => {
        const cardWithSpace = '6222 0212 3456 7890';
        const result = maskBankCard(cardWithSpace);

        expect(result).toBe('****7890');
      });
    });
  });

  describe('maskIdCard', () => {
    describe('主路径 - 正常身份证号脱敏', () => {
      it('应该保留前6位和后4位，中间用********替换', () => {
        const idCard = '110101199001011234';
        const result = maskIdCard(idCard);

        expect(result).toBe('110101********1234');
      });

      it('对于15位身份证号，应该保留前6位和后4位（如果长度>=8）', () => {
        const idCard15 = '110101900101123';
        const result = maskIdCard(idCard15);

        expect(result).toBe('110101********1123');
      });
    });

    describe('边界路径 - 短身份证号处理', () => {
      it('当身份证号长度小于8位时，应该返回原值', () => {
        const shortIdCard = '1234567';
        const result = maskIdCard(shortIdCard);

        expect(result).toBe('1234567');
      });

      it('当身份证号长度等于8位时，应该正常脱敏', () => {
        const idCardOf8 = '12345678';
        const result = maskIdCard(idCardOf8);

        expect(result).toBe('123456********5678');
      });

      it('当身份证号为空字符串时，应该返回空字符串', () => {
        const emptyIdCard = '';
        const result = maskIdCard(emptyIdCard);

        expect(result).toBe('');
      });
    });

    describe('边界路径 - null/undefined 处理', () => {
      it('当输入为 null 时，应该返回空字符串', () => {
        const result = maskIdCard(null as unknown as string);

        expect(result).toBe('');
      });

      it('当输入为 undefined 时，应该返回空字符串', () => {
        const result = maskIdCard(undefined as unknown as string);

        expect(result).toBe('');
      });
    });

    describe('边界路径 - 特殊字符处理', () => {
      it('当身份证号包含字母X（18位身份证最后一位）时，应该正常处理', () => {
        const idCardWithX = '11010119900101123X';
        const result = maskIdCard(idCardWithX);

        expect(result).toBe('110101********123X');
      });

      it('当身份证号包含小写字母x时，应该正常处理', () => {
        const idCardWithx = '11010119900101123x';
        const result = maskIdCard(idCardWithx);

        expect(result).toBe('110101********123x');
      });
    });
  });

  describe('maskPhone', () => {
    describe('主路径 - 正常手机号脱敏', () => {
      it('应该保留前3位和后4位，中间用****替换', () => {
        const phone = '13800138000';
        const result = maskPhone(phone);

        expect(result).toBe('138****8000');
      });

      it('对于11位手机号，应该正常脱敏', () => {
        const phone11 = '13912345678';
        const result = maskPhone(phone11);

        expect(result).toBe('139****5678');
      });
    });

    describe('边界路径 - 短手机号处理', () => {
      it('当手机号长度小于11位时，应该返回原值', () => {
        const shortPhone = '1380013800';
        const result = maskPhone(shortPhone);

        expect(result).toBe('1380013800');
      });

      it('当手机号长度等于11位时，应该正常脱敏', () => {
        const phoneOf11 = '13812345678';
        const result = maskPhone(phoneOf11);

        expect(result).toBe('138****5678');
      });

      it('当手机号为空字符串时，应该返回空字符串', () => {
        const emptyPhone = '';
        const result = maskPhone(emptyPhone);

        expect(result).toBe('');
      });
    });

    describe('边界路径 - null/undefined 处理', () => {
      it('当输入为 null 时，应该返回空字符串', () => {
        const result = maskPhone(null as unknown as string);

        expect(result).toBe('');
      });

      it('当输入为 undefined 时，应该返回空字符串', () => {
        const result = maskPhone(undefined as unknown as string);

        expect(result).toBe('');
      });
    });

    describe('边界路径 - 特殊字符处理', () => {
      it('当手机号包含连字符时，应该只处理长度，保留特殊字符', () => {
        const phoneWithDash = '138-0013-8000';
        const result = maskPhone(phoneWithDash);

        expect(result).toBe('138****8000');
      });

      it('当手机号包含空格时，应该只处理长度，保留空格', () => {
        const phoneWithSpace = '138 0013 8000';
        const result = maskPhone(phoneWithSpace);

        expect(result).toBe('138****8000');
      });

      it('当手机号包含国际区号+86时，应该只处理长度', () => {
        const phoneWithCountry = '+8613800138000';
        const result = maskPhone(phoneWithCountry);

        expect(result).toBe('+86****8000');
      });
    });

    describe('边界路径 - 固定电话处理', () => {
      it('当输入为固定电话号码（不含区号，长度小于11）时，应该返回原值', () => {
        const landline = '12345678';
        const result = maskPhone(landline);

        expect(result).toBe('12345678');
      });
    });
  });
});
