import {Request, Response} from "express";
import Context from "../schema/context";
import connection from "../ormconfig";
import schema from "../shared/directives/loadSchema";
import {PaymentStatus} from "../schema/root/enum";
import {WEBHOOK_TYPE} from "../shared/config";

export const stripeCallback = async (req:Request, res:Response) => {
    const ctx = Context.getInstance(connection,schema,req)
    const data = req.body.data.object
    if(data.captured){
        const {type} = data.metadata
        if(type === WEBHOOK_TYPE.SUBSCRIPTION){
            const {subscriptionPaymentId} = data.metadata
            const subscriptionPayment = await ctx.subscriptionPayment.repository.findOneBy({id:subscriptionPaymentId})
            subscriptionPayment.paymentStatus = PaymentStatus.SUCCESS
            await Promise.all([
                ctx.subscription.assignSubscriptionPlan({
                    brandId: subscriptionPayment.brandId,
                    subscriptionPaymentPlanId: subscriptionPayment.subscriptionPaymentPlanId,
                    paymentStatus: PaymentStatus.SUCCESS
                }),
                subscriptionPayment.save()
            ])
        }
    }
    return res.status(200).json({status: true})
}