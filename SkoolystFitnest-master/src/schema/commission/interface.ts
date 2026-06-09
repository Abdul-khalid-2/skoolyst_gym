export interface PTCommissionInput {
    serviceId:string
    instructorId:string
    customerId:string
    paymentId:string
    sessionContractId:string
}

export interface PTCommissionValidate {
    serviceId:string
    instructorId:string
    customerId:string
}

export interface ClassCommissionInput {
    classId:string
    instructorId:string
    customerId:string
    amount:number
}

export interface GetPTCommissionAmount {
    serviceId:string
    instructorId:string
}

export interface PTCommissionFilter {
    gymId:string
    instructorId?:string
    settlement: boolean|undefined
    startDate: Date
    endDate: Date
}

export interface PTCommissionRefund {
    sessionContractId:string
    gymProfitPercentage: number
}