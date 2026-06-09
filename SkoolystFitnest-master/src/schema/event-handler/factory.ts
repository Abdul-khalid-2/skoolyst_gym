import RoleCrud from './topics/RoleCrud';
import PermissionCrud from './topics/PermissionCrud';
import PaymentCallbackEvent from './topics/PaymentCallbackEvent';

export default class Factory {
    constructor(topic: string, payload: any, context: any) {
        try {
            switch (topic) {
                case 'RoleCrud':
                    return new RoleCrud(context, topic, payload);
                case 'PermissionCrud':
                    return new PermissionCrud(context, topic, payload);
                case 'PaymentCallbackEvent':
                    return new PaymentCallbackEvent(context, topic, payload);
            }
        } catch (error: any) {
            console.log('Factory Error', error);
        }
    }
    run() {}
}