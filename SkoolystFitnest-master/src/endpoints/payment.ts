import {Request, Response} from 'express'
import connection from "../ormconfig";
import schema from '../shared/directives/loadSchema';
import Context from "../schema/context";
import {OrderType} from "../schema/root/enum";

export const billingTotal = async (req:Request, res:Response) => {
    if(!req.body.orderType){
        return res.status(200).json({
            status: false,
            message: 'Order type is required.',
        });
    }
    if(!req.body.customerId){
        return res.status(200).json({
            status: false,
            message: 'Customer is required.',
        });
    }
    if(req.body.orderType === OrderType.GYM_CLASS){
        if(!req.body.scheduleId){
            return res.status(200).json({
                status: false,
                message: 'scheduleId is required.',
            });
        }
        if(!req.body.bookedFor){
            return res.status(200).json({
                status: false,
                message: 'BookedFor is required.',
            });
        }
        if(!req.body.bookedTime){
            return res.status(200).json({
                status: false,
                message: 'bookedTime is required.',
            });
        }
        if(!req.body.scheduleGroupId){
            return res.status(200).json({
                status: false,
                message: 'scheduleGroupId is required.',
            });
        }
    }else if(req.body.orderType === OrderType.MEMBERSHIP){
        if(!req.body.membershipPlanId){
            return res.status(200).json({
                status: false,
                message: 'Membership plan is required.',
            });
        }
        if(!req.body.paymentPlanId){
            return res.status(200).json({
                status: false,
                message: 'Payment plan is required.',
            });
        }
    }else if(req.body.orderType === OrderType.MEMBERSHIP_RENEW){
        if(!req.body.membershipId){
            return res.status(200).json({
                status: false,
                message: 'Membership is required.',
            });
        }
    }
    const ctx = Context.getInstance(connection,schema,req,req.user)
    const _billingTotal = await ctx.payment.billingTotal(req.body)
    return res.status(200).json(_billingTotal)
}