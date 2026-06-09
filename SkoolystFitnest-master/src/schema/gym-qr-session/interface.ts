export interface GymQrFilterInterface {
    adminId: string;
    customerId: string;
    gymId: string;
    startDate?: Date;
    endDate?: Date;
}

export interface SaveGymQrSessionInput {
    gymId: string
    bioDate: Date
	bioTime: string
    type?: GymQrSessionType
    state: GymQrSessionState
    adminIds?: [string]
    customerIds?: [string]
}

export enum GymQrSessionType {
    FACE = 'FACE',
    MANUAL = 'MANUAL',
    GYM_QR_CODE = 'GYM_QR_CODE',
    FINGERPRINT = 'FINGERPRINT',
}

export enum GymQrSessionState {
    CHECK_IN = 'CHECK_IN',
    CHECK_OUT = 'CHECK_OUT',
    OVERTIME_IN = 'OVERTIME_IN',
    OVERTIME_OUT = 'OVERTIME_OUT',
}