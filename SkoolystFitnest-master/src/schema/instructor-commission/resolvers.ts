import Context from '../context';
import {OrderType} from "../root/enum";
import {InstructorCommissionFilter, SaveInstructorCommission} from "./interface";

export default {
    Query: {
        instructorContractCommission(root: any, {params}: any, context: Context) {
            const _param = {...params, orderType: OrderType.PRIVATE_COACH} as InstructorCommissionFilter
            return context.instructorCommission.getAll(_param);
        },
        instructorClassCommission(root: any, {input}: any, context: Context) {
            const param = {...input, orderType: OrderType.GYM_CLASS} as InstructorCommissionFilter
            return context.instructorCommission.getAll(param);
        },
    },
    Mutation: {
        saveContractCommission(root: any, {input}: any, context: Context) {
            const param = {...input, orderType: OrderType.PRIVATE_COACH} as SaveInstructorCommission
            return context.instructorCommission.save(param)
        },
        saveClassCommission(root: any, {input}: any, context: Context) {
            const param = {...input, orderType: OrderType.GYM_CLASS} as SaveInstructorCommission
            return context.instructorCommission.save(param)
        }
    }
};
