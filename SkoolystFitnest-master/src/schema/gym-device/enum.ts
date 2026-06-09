export const GymDeviceError = {
    GYM_NOT_FOUND: 'GYM_NOT_FOUND',
    DEVICE_ALREADY_EXIST: 'DEVICE_ALREADY_EXIST',
    DEVICE_NOT_FOUND: 'DEVICE_NOT_FOUND',
    NOT_ALLOWED: 'NOT_ALLOWED',
    INVALID_INPUT: 'INVALID_INPUT',
};

export enum GymDeviceDirection {
    ENTRY = 'ENTRY',
    EXIT = 'EXIT'
}

export enum GymDeviceStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE'
}

export interface GymDeviceInterface {
    id?:string,
    deviceId: string
    gymId:string
}

export interface ValidateAccessInterface {
    deviceId: string
    customerId: string
    direction: GymDeviceDirection
}