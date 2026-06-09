import {CommissionType} from "./enum";
import {OrderType} from "../root/enum";

interface CommissionRates {
    type: CommissionType
    classId?: string
    serviceId?: string
    percentage?: number
    amount?: number
}

export interface SaveInstructorCommission {
    instructorId: string
    orderType: OrderType
    rates: [CommissionRates]
}

export interface InstructorCommissionFilter {
    gymId: string
    instructorId: string
    orderType: OrderType
}