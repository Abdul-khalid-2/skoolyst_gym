import { includes } from "lodash";

export const roundNumber = (number: any, decimals: any) => {
    if (!decimals) {
        decimals = 0;
    }
    // @ts-ignore: Unreachable code error
    return Number(Math.round(parseFloat(number) + 'e' + decimals) + 'e-' + decimals);
};

// const precision = Math.pow(10, 3);

class Money {
    decimals: any;
    precision: any;
    lowestDenomination: any;
    value: any;
    intValue: number;
    code: string;

    constructor(value: any, decimals: any, lowestDenomination: any, code: string) {
        this.decimals = parseInt(decimals, 10);
        this.lowestDenomination = parseFloat(lowestDenomination);
        this.code = code;
        if (!this.decimals) {
            throw new Error('decimals is required!');
        }
        if (!this.lowestDenomination) {
            throw new Error('lowestDenomination is required!');
        }
        this.precision = Math.pow(10, this.decimals);
        if (value) {
            this.value = parseFloat(parseFloat(value).toFixed(this.decimals));
            this.intValue = this.value * this.precision;
        } else {
            this.value = 0;
            this.intValue = 0;
        }
    }

    add(input: any) {
        return toMoney(
            this.parse(input) + this.intValue,
            this.decimals,
            this.lowestDenomination,
            this.precision,
            this.code
        );
    }

    sub(input: any) {
        return toMoney(
            this.intValue - this.parse(input),
            this.decimals,
            this.lowestDenomination,
            this.precision,
            this.code
        );
    }

    mult(num: number) {
        return toMoney(this.intValue * Number(num), this.decimals, this.lowestDenomination, this.precision, this.code);
    }

    div(num: number) {
        return toMoney(this.intValue / Number(num), this.decimals, this.lowestDenomination, this.precision, this.code);
    }

    // money -> intValue
    // Number -> * 1000
    // string -> Number(string) * 1000
    parse(input: any) {
        if (input instanceof Money) {
            return input.intValue;
        }

        if (input instanceof Number) {
            // @ts-ignore: Unreachable code error
            return input * this.precision;
        }

        return parseFloat(parseFloat(input).toFixed(this.decimals)) * this.precision;
    }

    toString() {
        return this.value.toFixed(this.decimals);
    }

    round() {
        let value = roundNumber(this.value, this.decimals);
        value *= this.precision;
        const x = this.lowestDenomination * this.precision;
        return toMoney(Math.round(value / x) * x, this.decimals, this.lowestDenomination, this.precision, this.code);
    }

    toCurrencyValue() {
        return this.round().value.toFixed(this.decimals);
    }

    toCurrencyLabel() {
        return this.round().value.toFixed(this.decimals) + ' ' + this.code;
    }

    static respectCurrencyPresision(amount: number, currencyCode: string): boolean {
        return amount * Math.pow(10, this.getCurrencyPrecision(currencyCode)) != Number.parseInt(this.formatCurrency(currencyCode)(amount));
    }

    static formatCurrency(currencyCode: string): any {
        let precision = this.getCurrencyPrecision(currencyCode);
        return (amount: any): number => {
            return Number.parseInt((Number(amount) * Math.pow(10, precision)).toString(), 10);
        };
    }

    static getCurrencyPrecision(code: string): any {
        let precision
        switch (true) {
            case includes(["BHD", "LYD", "JOD", "KWD", "OMR", "TND"], code):
                precision = 3;
                break;
            case includes(["BIF", "DJF", "GNF", "ISK", "KMF", "XAF", "CLF", "XPF", "JPY", "PYG", "RWF", "KRW", "VUV", "VND", "XOF"], code):
                precision = 1;
                break;
            default:
                precision = 2;
        }
        return precision;
    }

    static displayAmount(codeOrSymbol:string, amount: number) {
        if (!amount) return 0;
        const formattedAmount = amount.toLocaleString('en', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        })
        return (`${codeOrSymbol} ${formattedAmount}`).trim();
    };
}

function toMoney(intValue: number, decimals: number, lowestDenomination: number, precision: number, code: string) {
    return new Money(intValue / precision, decimals, lowestDenomination, code);
}

export default Money;
