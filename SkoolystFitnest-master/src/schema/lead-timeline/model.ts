import BaseModel from '../baseModel';
import Context from '../context';
import {LeadTimeline as LeadTimelineEntity} from '../../database/entity/LeadTimeline';
import {createLoaders} from './loaders';
import { accessRulesByRoleHierarchy } from "../../shared/directives/DataRoleUtils";
import {SaveLeadTimeline} from './enum';
import {FollowUpError} from '../lead-follow-up/enum';
import {isArray, isEmpty} from 'lodash';
//import {fetchAdminsByIds, fetchInstructorsByIds, fetchServicesIds} from '../../shared/directives/axiosCalls';
// import {LeadTimelineType} from '../../database/entity/root/enums';

export default class LeadTimeline extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(LeadTimelineEntity), context);
        this.context = context;
        this.loaders = createLoaders(this);
    }

    resolveParamsToFilters(
        query: any,
        params: {
            gymId?: string;
            leadId?: string;
        }
    ) {
        params = params || {};
        if (params.gymId) {
            query.andWhere('timeline.gymId = :gymId');
        }
        if (params.leadId) {
            query.andWhere('timeline.leadId = :leadId');
        }
        query.setParameters(params);
        return query;
    }

    // async getAll(
    //   paging: object,
    //   params: {
    //     gymId?: string;
    //     leadId?: string;
    //   }
    // ) {
    //   let query = this.repository.createQueryBuilder('timeline');
    //   query.innerJoinAndSelect('timeline.lead', 'lead');
    //   query.orderBy('timeline.createdAt', 'DESC');
    //   const filteredQuery = await addQueryBuilderFilters(this.context, query, params);
    //   query = filteredQuery.query;
    //   params = filteredQuery.params;
    //   query = this.resolveParamsToFilters(query, params);
    //   const result: any = await this.paginator(query, paging);
    //   result.list = await this.addAdminName(result.list);
    //   result.list = await this.addEntitiesById(result.list);
    //   return result;
    // }

    async saveValidate(input: any) {
        const errors: any[] = [];
        let message = null;
        const existingLead = await this.context.lead.getById(input.leadId);
        const data = {existingLead};
        if (existingLead == null) {
            errors.push(FollowUpError.INVALID_LEAD_ID);
            message = 'No lead with the given ID was found!';
        } else {
            if (!input.external && !(await accessRulesByRoleHierarchy(this.context, {gymId: data.existingLead.gymId})) ) {
                errors.push(FollowUpError.NOT_ALLOWED);
                message = 'Not allowed';
            }
        }
        return {data, errors, message};
    }

    async save(input: SaveLeadTimeline) {
        let errorMessage = null;
        try {

            const {data, errors, message} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return {errors, error: errors[0], errorMessage: message};
            }
            const {existingLead} = data;
            let leadTimeline: any = new LeadTimelineEntity();
            leadTimeline.leadId = input.leadId;
            leadTimeline.gymId = existingLead.gymId;
            leadTimeline.createdBy = input.createdBy || this.context.adminId;
            leadTimeline.type = input.type;
            leadTimeline.callDetails = input.callDetails;
            leadTimeline.taskDetails = input.taskDetails;
            leadTimeline.appointmentDetails = input.appointmentDetails;
            leadTimeline.noteDetails = input.noteDetails;
            leadTimeline.emailDetails = input.emailDetails;
            leadTimeline.notificationDetails = input.notificationDetails;
            leadTimeline.leadDetails = input.leadDetails;
            leadTimeline.membershipDetails = input.membershipDetails;
            leadTimeline.trialDetails = input.trialDetails;
            leadTimeline.serviceContractDetails = input.serviceContractDetails;
            leadTimeline.classBookingDetails = input.classBookingDetails;
            await this.connection.manager.save(leadTimeline);
            return {leadTimeline, errors, error: errors[0], errorMessage};
        } catch (error: any) {
            if (error.severity)
                return {
                    errors: [FollowUpError.INTERNAL_SERVER_ERROR],
                    error: FollowUpError.INTERNAL_SERVER_ERROR,
                    errorMessage: error.message,
                };
            return {errors: [error.code], errorMessage: error.message, error: error.code};
        }
    }

    // async addEntitiesById(leadTimelines:any) {
    //   let cbInstructorIds: any = [];
    //   let scInstructorIds: any = [];
    //   let scServiceIds: any = [];
    //   let calledByIds: any = [];
    //   let callFollowUpBy: any = [];
    //   let assigneeIds: any = [];
    //   for (const leadTimeline of leadTimelines) {
    //     switch (leadTimeline.type) {
    //       case LeadTimelineType.CLASS_BOOKING:
    //       case LeadTimelineType.CLASS_CANCELLATION:
    //       case LeadTimelineType.CLASS_ATTENDANCE:
    //         const classBookingDetails = JSON.parse(leadTimeline.classBookingDetails);
    //         cbInstructorIds = [...cbInstructorIds, ...classBookingDetails.instructorIds];
    //         break;
    //       case LeadTimelineType.SERVICE_CONTRACT_BOOKING:
    //       case LeadTimelineType.PT_CONTRACT_PURCHASE:
    //       case LeadTimelineType.PT_CONTRACT_EDIT:
    //       case LeadTimelineType.ADD_SESSION_CONTRACT:
    //       case LeadTimelineType.PT_CONTRACT_PURCHASE_SPLIT_PAYMENT:
    //         const serviceContractDetails = JSON.parse(leadTimeline.serviceContractDetails);
    //         if (serviceContractDetails) {
    //           scInstructorIds.push(serviceContractDetails.instructorId)
    //           scServiceIds.push(serviceContractDetails.serviceId)
    //         }
    //         break;
    //
    //       case LeadTimelineType.CALL:
    //       case LeadTimelineType.CALL_MODIFICATION:
    //         const callDetails = JSON.parse(leadTimeline.callDetails);
    //         calledByIds.push(callDetails.calledBy)
    //         callFollowUpBy.push(callDetails.callFollowUpBy)
    //         break;
    //
    //       case LeadTimelineType.TASK:
    //       case LeadTimelineType.TASK_MODIFICATION:
    //         const taskDetails = JSON.parse(leadTimeline.taskDetails);
    //         assigneeIds.push(taskDetails.assigneeId)
    //         break;
    //     }
    //   }
    //   leadTimelines = await this.addClassBookingEntities(leadTimelines,{instructorIds:cbInstructorIds})
    //   leadTimelines = await this.addCoachBookingEntities(leadTimelines,{instructorIds:scInstructorIds,serviceIds:scServiceIds})
    //   leadTimelines = await this.addCallEntities(leadTimelines,{calledByIds,callFollowUpBy})
    //   leadTimelines = await this.addTaskEntities(leadTimelines,{assigneeIds})
    //   return leadTimelines;
    // }
    //
    // /**
    // * Helper method to bind class booking entities
    // * */
    // async addClassBookingEntities(leadTimelines:any,entities:any){
    //   if (entities.instructorIds.length > 0) {
    //     entities.instructorIds = Array.from(new Set(entities.instructorIds)).join(',');
    //     let result:any = await fetchInstructorsByIds(entities.instructorIds);
    //     result = result?.data ? result?.data : null;
    //     if (result) {
    //       for (const [index, leadTimeline] of leadTimelines.entries()) {
    //         if ([LeadTimelineType.CLASS_BOOKING,LeadTimelineType.CLASS_CANCELLATION,LeadTimelineType.CLASS_ATTENDANCE].includes(leadTimeline.type)) {
    //           const classBookingDetails = JSON.parse(leadTimeline.classBookingDetails);
    //           classBookingDetails.instructors = [];
    //           for (const instructorId of classBookingDetails.instructorIds) {
    //             classBookingDetails.instructors.push({
    //               id: instructorId,
    //               name: result[instructorId]?.fullName,
    //             });
    //           }
    //           leadTimelines[index].classBookingDetails = JSON.stringify(classBookingDetails);
    //         }
    //       }
    //     }
    //   }
    //   return leadTimelines;
    // }
    //
    // /**
    // * Helper method to bind coach booking entities
    // * */
    // async addCoachBookingEntities(leadTimelines:any,entities:any){
    //   if(entities.instructorIds.length>0){
    //     entities.instructorIds = Array.from(new Set(entities.instructorIds)).join(',');
    //     entities.serviceIds = Array.from(new Set(entities.serviceIds)).join(',');
    //     let instructors: any = await fetchAdminsByIds(entities.instructorIds);
    //     let services: any = await fetchServicesIds(entities.serviceIds);
    //     instructors = instructors?.data ? instructors?.data : null;
    //     services = services?.data ? services?.data : null;
    //     if (instructors) {
    //       for (const [index, leadTimeline] of leadTimelines.entries()) {
    //         if ([LeadTimelineType.SERVICE_CONTRACT_BOOKING, LeadTimelineType.PT_CONTRACT_PURCHASE, LeadTimelineType.PT_CONTRACT_EDIT,
    //           LeadTimelineType.ADD_SESSION_CONTRACT, LeadTimelineType.PT_CONTRACT_PURCHASE_SPLIT_PAYMENT
    //         ].includes(leadTimeline.type)) {
    //           const serviceContractDetails = JSON.parse(leadTimeline.serviceContractDetails);
    //           if (serviceContractDetails) {
    //             serviceContractDetails.instructor = instructors?.[serviceContractDetails.instructorId] ? instructors[serviceContractDetails.instructorId]?.fullName : '';
    //             serviceContractDetails.service = services?.[serviceContractDetails.serviceId] ? services[serviceContractDetails.serviceId].name : '';
    //           }
    //           leadTimelines[index].serviceContractDetails = JSON.stringify(serviceContractDetails);
    //         }
    //       }
    //     }
    //   }
    //   return leadTimelines
    // }
    //
    // /**
    //  * Helper method to bind call entities
    //  * */
    // async addCallEntities(leadTimelines:any,entities:any){
    //   if(entities.calledByIds.length>0 || entities.callFollowUpBy.length>0){
    //     const ids = [...entities.calledByIds,...entities.callFollowUpBy]
    //     let result: any = await fetchAdminsByIds(Array.from(new Set(ids)).join(','));
    //     result = result?.data ? result?.data : null;
    //     if (result) {
    //       for (const [index, leadTimeline] of leadTimelines.entries()) {
    //         if ([LeadTimelineType.CALL,LeadTimelineType.CALL_MODIFICATION].includes(leadTimeline.type)) {
    //           const callDetails = JSON.parse(leadTimeline.callDetails);
    //           callDetails.calledByName = result?.[callDetails.calledBy] ? result[callDetails.calledBy]?.fullName : '';
    //           callDetails.callFollowUpByName = result?.[callDetails.callFollowUpBy] ? result[callDetails.callFollowUpBy]?.fullName : '';
    //           leadTimelines[index].callDetails = JSON.stringify(callDetails);
    //         }
    //       }
    //     }
    //   }
    //   return leadTimelines
    // }
    //
    // /**
    //  * Helper method to bind task entities
    //  * */
    // async addTaskEntities(leadTimelines:any,entities:any){
    //   if(entities.assigneeIds.length>0){
    //     entities.assigneeIds = Array.from(new Set(entities.assigneeIds)).join(',');
    //     let result: any = await fetchAdminsByIds(entities.assigneeIds);
    //     result = result?.data ? result?.data : null;
    //     if (result) {
    //       for (const [index, leadTimeline] of leadTimelines.entries()) {
    //         if ([LeadTimelineType.TASK,LeadTimelineType.TASK_MODIFICATION].includes(leadTimeline.type)) {
    //           const taskDetails = JSON.parse(leadTimeline.taskDetails);
    //           taskDetails.assigneeName = result?.[taskDetails.assigneeId] ? result[taskDetails.assigneeId]?.fullName : '';
    //           leadTimelines[index].taskDetails = JSON.stringify(taskDetails);
    //         }
    //       }
    //     }
    //   }
    //   return leadTimelines
    // }
    //
    // async addAdminName(leadTimelines: any) {
    //   try {
    //     const id = isArray(leadTimelines) ? leadTimelines.map((e: { createdBy: string }) => e.createdBy).join(',') : leadTimelines.createdBy
    //     const usersResponse = await fetchAdminsByIds(id);
    //     const admins = usersResponse?.data ? usersResponse?.data : null;
    //     if(isArray(leadTimelines)){
    //       for (const [index, leadTimeline] of leadTimelines.entries()) {
    //         leadTimelines[index].createdByName =
    //             leadTimeline.createdBy && admins && admins[leadTimeline.createdBy]
    //                 ? admins[leadTimeline.createdBy]?.fullName
    //                 : '';
    //       }
    //     }else{
    //       leadTimelines.createdByName = admins[leadTimelines.createdBy]?.fullName
    //     }
    //   } catch (error: any) {
    //     console.log('\n Lead timeline / addAdminName / error :', error);
    //   }
    //   return leadTimelines;
    // }
}
