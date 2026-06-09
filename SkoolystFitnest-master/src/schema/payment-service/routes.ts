import { adminPlatformUrl } from '../../shared/config';
import { paymentProviders, TapChargeStatus } from './enum';
import { TapAuthorizeStatus, TapToken } from './interfaces';
import { parse } from "url";
import { CustomerCardTokenStatuses } from '../customer-card-token/enum';
import { In } from 'typeorm';
import {GatewayCallbackType, PaymentStatus} from "../root/enum";
import {Status} from "../../database/entity/root/enums";

export const checkoutPaymentCallbackRoute = async (req: any, res: any): Promise<any> => {
  const { context } = res.locals;
  const psResponse = await context.paymentService.paymentStatus({
    id: req.query['cko-session-id'],
  });

  if (psResponse.error) {
    return res.send(psResponse.error);
  }

  let errorResponseUrl = '';
  try {
    if (psResponse) {
      if (psResponse.actions && psResponse.actions.length > 0) {
        if (psResponse.actions[0]) {
          const responseCode = psResponse.actions[0].response_code;
          const responseSummary = psResponse.actions[0].response_summary;
          errorResponseUrl = `&rC=${responseCode}&rS=${responseSummary}`;
        }
      } else if (!Boolean(psResponse.approved)) {
        if (psResponse.status) {
          errorResponseUrl = `&rS=${psResponse.status}`;
        }
      }
    }
  } catch (e) {
    console.log('[checkoutPaymentCallbackRoute.2]', e);
  }

  const resolvedPayment = await context.payment.resolvePaymentCallback(psResponse);
  let responseRedirect = `${adminPlatformUrl}`;

  if (resolvedPayment.redirectToAdminPlatform) {
    if (resolvedPayment.success === true) {
      responseRedirect += `/success-checkout?trackid=${resolvedPayment.trackid}&success=${resolvedPayment.success}`;
    } else {
      responseRedirect += `/failed-checkout?trackid=${resolvedPayment.trackid}&success=${resolvedPayment.success}`;
    }
    // res.redirect(responseRedirect);
    // res.setHeader('Content-Type', 'text/html');
    // res.send('<h2>Test String</h2>');
    return res.send({ type: 'redirect', redirectTo: responseRedirect });
  } else {
    return res.send({
      redirect: resolvedPayment.redirect,
      trackid: resolvedPayment.trackid,
    });
  }
};

/**
 * A callback handler to mark tap payments paid.
 * */
export const tapPaymentCallbackRoute = async (req: any, res: any): Promise<any> => {
  const { context } = res.locals;
  const chargeId = req.body.id
  const { gymId, paymentId } = req.body.metadata
  const chargeDetails = await context.paymentService.paymentProviders[paymentProviders.TAP].tapChargeDetails(chargeId, gymId)
  if(chargeDetails.status === TapChargeStatus.CAPTURED){
    const psResponse = { paymentStatus: PaymentStatus.SUCCESS, referenceOrderId: paymentId, rawResponse: chargeDetails  }
    await context.payment.resolvePaymentCallback(psResponse);
  }
  return res.send({body: req.body,query:req.query})
}

/**
* Generic method to handle authorize.
* */
export const authorizeCallback = async (req: any, res: any): Promise<any> => {
  const { context } = res.locals;
  const { query } = parse(req.body.redirect.url, true)
  /**
   * Save card details for tap via IPN callback
   * */
  if(query.type === GatewayCallbackType.SAVED_CARD){
    const { status, source, metadata, customer, response, payment_agreement  } = req.body
    const { gymId, customerId } = metadata
    const tapToken:TapToken = await context.paymentService.paymentProviders[paymentProviders.TAP].retrieveTapToken(source.id,gymId)

    /**
    * Delete fingerprint if declined so user can try to re-create the same card without reactivating
    * declined card along with keeping declined card record for 3DS verification callback use.
    * */
    if(status === TapAuthorizeStatus.DECLINED){
      delete tapToken.card.fingerprint
    }

    await context.paymentService.paymentProviders[paymentProviders.TAP].saveCustomerCardToken(tapToken,{
      gymId, customerId,
      customerToken: customer.id,
      source:metadata.source,
      providerRaw:JSON.stringify(req.body),
      message:response.message,
      agreementId: payment_agreement.id,
      contractId: payment_agreement.contract.id,
      status: status === TapAuthorizeStatus.AUTHORIZED ? CustomerCardTokenStatuses.ACTIVE : CustomerCardTokenStatuses.DECLINED
    })
  }
  return res.send({ status: true })
}

/**
 * Generic method to callback from client to verify entity on redirect after successful payment.
 * */
export const verifyGatewayCallback = async (req: any, res: any): Promise<any> => {
  const { context } = res.locals;
  const { refId, type } = req.params
  let status:boolean = false, message:string|null = null
  if(type === GatewayCallbackType.SAVED_CARD){
    const customerCardToken = await context.customerCardToken.repository.findOneBy({ sourceToken:refId })
    status = customerCardToken && customerCardToken?.status === CustomerCardTokenStatuses.ACTIVE
    message = customerCardToken?.message
  }else if(type === GatewayCallbackType.PAYMENT) {
    const payment = await context.payment.repository.findOneBy({ id:refId })
    status = payment.paymentStatus === PaymentStatus.SUCCESS
  }
  return res.send({ status, type, message })
}

export const getDefaultCard = async (req:any, res:any): Promise<any> => {
  const { context } = res.locals;
  const { cardFilters }:any = req.body
  const query = context.customerCardToken.repository.createQueryBuilder()
  const gymIds = cardFilters.map((e:any) => e.gymId)
  const gymRows = await context.gym.repository.find({ where: { id: In(gymIds) } })
  const gym:any = {}, customerCardTokens:any = {}
  for (const gymRow of gymRows) {
    gym[gymRow.id] = gymRow
  }

  for (const [i,cardFilter] of cardFilters.entries()) {
    const sql = `(status = '${Status.ACTIVE}' AND gym_id = '${cardFilter.gymId}' AND customer_id = '${cardFilter.customerId}' AND is_default = true)`
    if(!i){
      query.where(sql)
    }else {
      query.orWhere(sql)
    }
  }
  const rows = await query.getMany();
  for (const row of rows) {
    if(!customerCardTokens[row.gymId]){
      customerCardTokens[row.gymId] = {}
    }
    customerCardTokens[row.gymId][row.customerId] = row
  }
  return res.send({ customerCardTokens })
}