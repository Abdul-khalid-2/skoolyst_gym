export const PaymentError = {
    MISSING_PARAMS: 'MISSING_PARAMS',
    NOT_EXISTS: 'NOT_EXISTS',
    TRANSACTION_EXCEPTION: 'TRANSACTION_EXCEPTION',
    EXCEPTION: 'EXCEPTION',
    NOT_ALLOWED: 'NOT_ALLOWED',
};

export enum DateSorting {
    ASC = 'ASC',
    DESC = 'DESC',
}

export enum InvoiceType {
    REFUND = 'REFUND',
    CHARGE = 'CHARGE'
}