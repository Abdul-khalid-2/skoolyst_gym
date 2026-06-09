import {Request, Response} from 'express'
import BiometricAttendanceQueue from "../queues/biometric-attendance-queue";
import Context from "../schema/context";
import connection from "../ormconfig";
import schema from "../shared/directives/loadSchema";
import { accessRulesByRoleHierarchy } from '../shared/directives/DataRoleUtils';
import { AdminError } from '../schema/admin/enum';

export const biometricAttendance = async (req:Request, res:Response) => {
    const ctx = Context.getInstance(connection,schema)
    const queue = BiometricAttendanceQueue.instance(ctx)
    await queue.execute(req.body)
    return res.status(200).json({ status: true, message: 'Received successfully.' })
}

export const updateCustomerBiometric = async (req:Request, res:Response) => {
    const ctx = Context.getInstance(connection,schema,req,req.user)
    const {gymId, customerId, biometricUserId, biometricUid} = req.body

    try{

        if (!(await accessRulesByRoleHierarchy(ctx, { gymId }))) {
            return {status: false, error: AdminError.NOT_ALLOWED, errorMessage: 'Permission denied' }
        }
    
        const customer = await ctx.customer.repository.findOne({
            where: {
                id: customerId,
                gymId
            }
        })
        if(!customer){
            return res.status(404).json({ status: false, message: 'Customer not found.' })
        }
        
        customer.biometricUserId = biometricUserId || null
        customer.biometricUid = biometricUid || null
        await ctx.customer.repository.save(customer)
        return res.status(200).json({ status: true, message: 'Biometric updated successfully.' })

    }catch(error){
        return res.status(500).json({ status: false, message: 'Internal server error.' })
    }

    
}