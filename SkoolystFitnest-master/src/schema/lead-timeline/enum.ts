import { LeadTimelineType } from "../../database/entity/root/enums";

export interface SaveLeadTimeline {
    leadId:string
    type:LeadTimelineType
    gymId:string
    createdBy?:string
    callDetails?:string
    taskDetails?:string
    appointmentDetails?:string
    noteDetails?:string
    emailDetails?:string
    notificationDetails?:string
    leadDetails?:string
    customerDetails?:string
    membershipDetails?:string
    trialDetails?:string
    serviceContractDetails?:string
    classBookingDetails?:string
    posPurchaseDetails?: string
    external?: boolean
}