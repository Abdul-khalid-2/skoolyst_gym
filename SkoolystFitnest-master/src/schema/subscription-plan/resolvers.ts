import Context from '../context';

export default {
    Query: {
        subscriptionPlans(root: any, {params}:any ,context: Context) {
            return context.subscriptionPlan.index(params);
        }
    }
};
